import { useGitHub } from '../hooks/useGitHub'
import { useI18n } from '../hooks/useI18n'
import ContributionGraph from './ContributionGraph'
import './GitHubActivity.css'

const GitHubActivity = () => {
  const { repos, loading, error, contributions, contributionsError, graphScale, setGraphScale } = useGitHub()
  const { t, lang } = useI18n()

  return (
    <div className="github-activity">
      <div className="github-header">
        <span className="status-dot" />
        <h3>{t('contact.githubActivity')}</h3>
      </div>

      <h4 className="github-section-title">{t('contact.githubStats')}</h4>

      <div className="github-graph-container">
        <div className="graph-controls">
          <button
            className={`graph-scale-btn ${graphScale === 'monthly' ? 'active' : ''}`}
            onClick={() => setGraphScale('monthly')}
            aria-label={t('contact.lastMonthAria')}
          >
            {t('contact.lastMonth')}
          </button>
          <button
            className={`graph-scale-btn ${graphScale === 'quarterly' ? 'active' : ''}`}
            onClick={() => setGraphScale('quarterly')}
            aria-label={t('contact.last3MonthsAria')}
          >
            {t('contact.last3Months')}
          </button>
        </div>
        {contributions && (
          <ContributionGraph
            contributions={contributions}
            days={graphScale === 'monthly' ? 30 : 90}
            label={t(graphScale === 'monthly' ? 'contact.lastMonth' : 'contact.last3Months')}
            alt={t('contact.githubGraphAlt')}
          />
        )}
        {!contributions && !contributionsError && <p className="loading">{t('contact.loading')}</p>}
        {contributionsError && <p className="error">{t('contact.loadError')}</p>}
      </div>

      <div className="github-latest-activity">
        <h4>{t('contact.latestActivity')}</h4>
        <div className="repos-list">
          {loading && <p className="loading">{t('contact.loading')}</p>}
          {error && <p className="error">{t('contact.loadError')}</p>}
          {!loading && !error && repos.map((repo) => (
            <a
              key={repo.id}
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="repo-card cursor-target"
            >
              <div className="repo-top">
                <span className="repo-name">{repo.name.toLowerCase()}</span>
                {repo.stargazers_count >= 4 && (
                  <span className="repo-stars">★ {repo.stargazers_count}</span>
                )}
              </div>
              <p className="repo-desc">{repo.description || t('contact.noDescription')}</p>
              <div className="repo-stats">
                <span>{t('contact.updatedAt')}: {new Date(repo.updated_at).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB')}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}

export default GitHubActivity
