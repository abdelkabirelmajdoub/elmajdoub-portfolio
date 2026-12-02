import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { copy, profiles, projects } from './content.js';
import './design.css';

const languageKey = 'portfolio-language';
const themeKey = 'portfolio-theme';

const icons = {
  down: 'M12 4v15m-6-6 6 6 6-6',
  up: 'M12 20V5m-6 6 6-6 6 6',
  external: 'M6 18 18 6M8 6h10v10',
  copy: 'M8 8h11v11H8zM5 16V5h11',
};

function Icon({ name }) {
  return (
    <svg className="control-icon" viewBox="0 0 24 24" width="20" height="20" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

function readPreference(key, options, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return options.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function savePreference(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The selected preference still applies for the current visit.
  }
}

function SideoutPreview({ language, labels }) {
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 640px)').matches);
  const [width, setWidth] = useState(0);
  const screen = useRef(null);
  const sourceWidth = phone ? 390 : 1220;
  const sourceHeight = phone ? 930 : 730;
  const scale = width / sourceWidth;

  useLayoutEffect(() => {
    const element = screen.current;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="sideout-preview">
      <div className="preview-toolbar">
        <p>{labels.sideoutCaption}</p>
        <div className="segmented" role="group" aria-label={labels.previewSize}>
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>{labels.desktop}</button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>{labels.phone}</button>
        </div>
      </div>
      <div className={phone ? 'preview-device phone' : 'preview-device'}>
        <div className="preview-screen" ref={screen} style={{ height: Math.round(sourceHeight * scale) }}>
          <iframe
            title={labels.sideoutCaption}
            aria-hidden="true"
            tabIndex="-1"
            sandbox=""
            src={language === 'ar' ? '/sideout-preview-ar.html' : '/sideout-preview.html'}
            style={{ width: sourceWidth, height: sourceHeight, transform: 'scale(' + scale + ')' }}
          />
        </div>
      </div>
    </div>
  );
}

function TouchlinePreview({ language, labels }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const clock = new Intl.DateTimeFormat(language, {
    hour: 'numeric', minute: '2-digit', second: '2-digit',
  });
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'full' });
  const timezone = clock.resolvedOptions().timeZone;

  return (
    <div className="clock-preview">
      <div>
        <p className="clock-label">{labels.localTime}</p>
        <time className="clock-time" dateTime={now.toISOString()}>{clock.format(now)}</time>
        <p>{date.format(now)}</p>
      </div>
      <div className="clock-description">
        <p>{labels.touchlineCaption}</p>
        <p>{labels.timezone}: <bdi dir="ltr">{timezone}</bdi></p>
      </div>
    </div>
  );
}

function Project({ project, language, labels }) {
  const [expanded, setExpanded] = useState(false);
  const [copyState, setCopyState] = useState('');
  const { category, summary, details, story } = project[language];
  const Preview = project.id === 'sideout' ? SideoutPreview : TouchlinePreview;

  async function copyLink() {
    const link = new URL(window.location.pathname, window.location.origin);
    link.hash = project.id;
    try {
      await navigator.clipboard.writeText(link.href);
      setCopyState('copied');
    } catch {
      setCopyState('copyError');
    }
  }

  return (
    <article className="project" id={project.id} aria-labelledby={project.id + '-title'}>
      <div className="project-row">
        <div className="project-name">
          <span className={'project-mark ' + project.id} aria-hidden="true"><span /></span>
          <div>
            <p className="project-category">{category}</p>
            <h3 id={project.id + '-title'} lang="en" dir="ltr">{project.name}</h3>
          </div>
        </div>
        <div className="project-info">
          <p>{summary}</p>
          <ul className="project-tech" role="list">
            {project.tech.map(tech => <li key={tech}><bdi lang="en">{tech}</bdi></li>)}
          </ul>
        </div>
        <a className="action action--secondary project-link" href={project.liveUrl}>
          <span>{labels.openProject}</span><Icon name="external" />
        </a>
      </div>
      <details className="project-details" onToggle={event => setExpanded(event.currentTarget.open)}>
        <summary>
          <span className="summary-icon" aria-hidden="true" />
          <span className="summary-open">{labels.preview}</span>
          <span className="summary-close">{labels.closePreview}</span>
        </summary>
        {expanded && (
          <div className="project-panel">
            <p className="project-description">{details}</p>
            <Preview language={language} labels={labels} />
            {story && (
              <details className="project-story">
                <summary>{labels.story}</summary>
                <dl>
                  {story.map(([title, text]) => (
                    <div key={title}>
                      <dt>{title}</dt>
                      <dd>{text}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
            <div className="project-actions">
              <button className="action action--secondary" type="button" onClick={copyLink}>
                <Icon name="copy" /><span>{labels.copyLink}</span>
              </button>
              <span role="status">{copyState && labels[copyState]}</span>
            </div>
          </div>
        )}
      </details>
    </article>
  );
}

function App() {
  const [language, setLanguage] = useState(() => {
    const browserLanguage = navigator.language.toLowerCase().split('-')[0];
    return readPreference(languageKey, ['en', 'ar'], browserLanguage === 'ar' ? 'ar' : 'en');
  });
  const [theme, setTheme] = useState(() => readPreference(themeKey, ['system', 'light', 'dark'], 'system'));
  const labels = copy[language];

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    root.dataset.theme = theme;
    document.title = labels.pageTitle;
    document.querySelector('meta[name="description"]').content = labels.description;
  }, [language, theme, labels]);

  useEffect(() => {
    const anchored = projects.find(project => '#' + project.id === window.location.hash);
    if (anchored) document.getElementById(anchored.id)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  function changeLanguage(event) {
    const next = event.target.value;
    setLanguage(next);
    savePreference(languageKey, next);
  }

  function changeTheme(event) {
    const next = event.target.value;
    setTheme(next);
    savePreference(themeKey, next);
  }

  return (
    <>
      <a className="skip" href="#projects">{labels.skip}</a>
      <header id="top" className="site-header">
        <div className="container header-content">
          <a className="brand" href="#top">
            <img src="/favicon.svg" alt="" width="44" height="44" />
            <span>{labels.brand}</span>
          </a>
          <div className="header-tools">
            <nav className="header-nav" aria-label={labels.primaryNavigation}>
              <a href="#projects">{labels.projectsNav}</a>
              <a href="#contact">{labels.contactNav}</a>
            </nav>
            <div className="preferences" role="group" aria-label={labels.preferences}>
              <span className="select-control">
                <select className="language-control" aria-label={labels.languageLabel} value={language} onChange={changeLanguage}>
                  <option value="en" lang="en">English</option>
                  <option value="ar" lang="ar">العربية</option>
                </select>
              </span>
              <span className="select-control">
                <select className="theme-control" aria-label={labels.appearance} value={theme} onChange={changeTheme}>
                  <option value="system">{labels.system}</option>
                  <option value="light">{labels.light}</option>
                  <option value="dark">{labels.dark}</option>
                </select>
              </span>
            </div>
          </div>
        </div>
      </header>
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-visual" aria-hidden="true">
            <img src="/sports-court.jpg" alt="" width="1536" height="1024" fetchPriority="high" />
          </div>
          <div className="container hero-content">
            <h1 id="hero-title">{labels.heroTitle[0]}<br />{labels.heroTitle[1]}</h1>
            <p>{labels.heroIntro}</p>
            <a className="action action--primary hero-link" href="#projects">
              <span>{labels.heroAction}</span><Icon name="down" />
            </a>
          </div>
        </section>
        <section className="container projects" id="projects" aria-labelledby="projects-title" tabIndex="-1">
          <div className="projects-heading">
            <h2 id="projects-title">{labels.projectHeading}</h2>
            <p>{labels.projectIntro}</p>
          </div>
          {projects.map(project => <Project key={project.id} project={project} language={language} labels={labels} />)}
        </section>
      </main>
      <footer className="site-footer" id="contact">
        <div className="container">
          <div className="profiles">
            <h2>{labels.profilesHeading}</h2>
            <div className="profile-links">
              {profiles.map(profile => (
                <a className="action action--secondary" key={profile.name} href={profile.url} rel="noreferrer">
                  <span lang="en">{profile.name}</span><Icon name="external" />
                </a>
              ))}
            </div>
          </div>
          <div className="footer-bottom">
            <span>{labels.brand}</span>
            <a className="action action--quiet" href="#top">{labels.backToTop}<Icon name="up" /></a>
          </div>
        </div>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
