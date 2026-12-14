import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Brings an entity model of the Minecraft mod into the portfolio: the part
// tree its renderer builds (cubes, box UV, pivots) as JSON, and its skins.
//
//   node scripts/import-mc-model.mjs <path/to/XxxClient.java> <name> <skin.png> [glow.png]
//
// The model's own Java runs, so helpers, loops and constants work as they do
// in the game: the class's static constants and every static method that
// builds cubes are copied into one file next to small stand-ins for the
// game's builder classes, which record what is built. Needs a JDK (java 11+).

const [source, name, skin, glow] = process.argv.slice(2)
if (!source || !name || !skin) {
  console.error('usage: node scripts/import-mc-model.mjs <XxxClient.java> <name> <skin.png> [glow.png]')
  process.exit(1)
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const java = readFileSync(source, 'utf8')
const lines = java.split('\n')

// Class-level constants: one line each, four spaces in
const constants = lines.filter((l) => /^ {4}(?:private |protected |public )?static final (?:float|double|int|boolean)(?:\[\])? \w+ = .*;\s*$/.test(l))

// Class-level static methods that build cubes, cut out by matching braces
const methods = []
lines.forEach((line, i) => {
  if (!/^ {4}(?:private |protected |public )?static (?:final )?[\w<>[\]]+ \w+\(/.test(line)) return
  let depth = 0
  let opened = false
  const body = []
  for (let k = i; k < lines.length; k++) {
    body.push(lines[k])
    for (const ch of lines[k]) {
      if (ch === '{') { depth++; opened = true }
      if (ch === '}') depth--
    }
    if (opened && depth === 0) break
  }
  const text = body.join('\n')
  if (text.includes('CubeListBuilder')) methods.push(text)
})
const entry = methods.find((m) => /static LayerDefinition \w+\(\)/.test(m))
if (!entry) throw new Error('no static LayerDefinition method in ' + source)
const entryName = entry.match(/static LayerDefinition (\w+)\(\)/)[1]

// Stand-ins for the game's builders: they keep the tree and print it as JSON
const STUBS = String.raw`
final class Mth {
    static final float PI = (float) Math.PI, HALF_PI = (float) (Math.PI / 2), TWO_PI = (float) (Math.PI * 2), DEG_TO_RAD = (float) (Math.PI / 180);
    static float sin(float v) { return (float) Math.sin(v); }
    static float cos(float v) { return (float) Math.cos(v); }
}
final class CubeDeformation {
    static final CubeDeformation NONE = new CubeDeformation(0);
    final float x, y, z;
    CubeDeformation(float g) { this(g, g, g); }
    CubeDeformation(float x, float y, float z) { this.x = x; this.y = y; this.z = z; }
    CubeDeformation extend(float g) { return new CubeDeformation(x + g, y + g, z + g); }
}
final class CubeListBuilder {
    final StringBuilder cubes = new StringBuilder();
    int u, v; boolean mirror;
    static CubeListBuilder create() { return new CubeListBuilder(); }
    CubeListBuilder texOffs(int u, int v) { this.u = u; this.v = v; return this; }
    CubeListBuilder mirror() { return mirror(true); }
    CubeListBuilder mirror(boolean m) { mirror = m; return this; }
    CubeListBuilder addBox(float x, float y, float z, float w, float h, float d) { return addBox(x, y, z, w, h, d, CubeDeformation.NONE); }
    CubeListBuilder addBox(float x, float y, float z, float w, float h, float d, boolean m) { mirror = m; return addBox(x, y, z, w, h, d); }
    CubeListBuilder addBox(String id, float x, float y, float z, float w, float h, float d) { return addBox(x, y, z, w, h, d); }
    CubeListBuilder addBox(String id, float x, float y, float z, float w, float h, float d, CubeDeformation g) { return addBox(x, y, z, w, h, d, g); }
    CubeListBuilder addBox(float x, float y, float z, float w, float h, float d, CubeDeformation g) {
        if (cubes.length() > 0) cubes.append(',');
        cubes.append(String.format(java.util.Locale.ROOT, "{\"uv\":[%d,%d],\"mirror\":%b,\"from\":[%s,%s,%s],\"size\":[%s,%s,%s],\"grow\":[%s,%s,%s]}",
            u, v, mirror, x, y, z, w, h, d, g.x, g.y, g.z));
        return this;
    }
}
final class PartPose {
    static final PartPose ZERO = new PartPose(0, 0, 0, 0, 0, 0);
    final float[] p;
    PartPose(float... p) { this.p = p; }
    static PartPose offset(float x, float y, float z) { return new PartPose(x, y, z, 0, 0, 0); }
    static PartPose rotation(float x, float y, float z) { return new PartPose(0, 0, 0, x, y, z); }
    static PartPose offsetAndRotation(float x, float y, float z, float rx, float ry, float rz) { return new PartPose(x, y, z, rx, ry, rz); }
}
final class PartDefinition {
    final String cubes; final PartPose pose;
    final java.util.LinkedHashMap<String, PartDefinition> children = new java.util.LinkedHashMap<>();
    PartDefinition(String cubes, PartPose pose) { this.cubes = cubes; this.pose = pose; }
    PartDefinition addOrReplaceChild(String name, CubeListBuilder b, PartPose pose) {
        PartDefinition child = new PartDefinition(b.cubes.toString(), pose);
        children.put(name, child);
        return child;
    }
    PartDefinition getChild(String name) { return children.get(name); }
    String json(String name) {
        StringBuilder s = new StringBuilder("{\"name\":\"" + name + "\",\"pose\":[");
        for (int i = 0; i < 6; i++) s.append(i > 0 ? "," : "").append(pose.p[i]);
        s.append("],\"cubes\":[").append(cubes).append("],\"children\":[");
        boolean first = true;
        for (var e : children.entrySet()) { s.append(first ? "" : ",").append(e.getValue().json(e.getKey())); first = false; }
        return s.append("]}").toString();
    }
}
final class MeshDefinition {
    final PartDefinition root = new PartDefinition("", PartPose.ZERO);
    PartDefinition getRoot() { return root; }
}
final class LayerDefinition {
    final MeshDefinition mesh; final int w, h;
    LayerDefinition(MeshDefinition mesh, int w, int h) { this.mesh = mesh; this.w = w; this.h = h; }
    static LayerDefinition create(MeshDefinition mesh, int w, int h) { return new LayerDefinition(mesh, w, h); }
}
`

const program = `${STUBS}
public class Model {
${constants.join('\n')}
${methods.join('\n\n')}
    public static void main(String[] args) {
        LayerDefinition layer = ${entryName}();
        System.out.println("{\\"texture\\":[" + layer.w + "," + layer.h + "],\\"root\\":" + layer.mesh.root.json("root") + "}");
    }
}
`

const dir = mkdtempSync(join(tmpdir(), 'mc-model-'))
try {
  const file = join(dir, 'Model.java')
  writeFileSync(file, program)
  const out = execFileSync('java', [file], { encoding: 'utf8' })
  const model = JSON.parse(out)
  const count = (n) => 1 + n.children.reduce((sum, c) => sum + count(c), 0)
  writeFileSync(join(ROOT, `src/themes/origami/models/${name}.json`), JSON.stringify(model) + '\n')
  copyFileSync(skin, join(ROOT, `public/assets/models/${name}.png`))
  if (glow) copyFileSync(glow, join(ROOT, `public/assets/models/${name}-glow.png`))
  console.log(`${basename(source)} → ${name}: ${count(model.root) - 1} parts, skin ${model.texture.join(' × ')}`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
