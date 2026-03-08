function ProjectCard({ project, onTryAgain }) {
    return (
        <div className="project-card">
            <div className="card-badges">
                <span className="badge badge-difficulty">
                    {project.difficulty}
                </span>
                <span className="badge badge-time">
                    Est. {project.estimated_time}
                </span>
            </div>

            <div className="card-title-block">
                <h2 className="project-name">{project.name}</h2>
                {project.tagline && (
                    <p className="project-tagline">{project.tagline}</p>
                )}
            </div>

            <div className="card-section">
                <h3 className="section-title">Objective</h3>
                <p className="section-text">{project.what_to_build}</p>
            </div>

            {project.steps && project.steps.length > 0 && (
                <div className="card-section">
                    <h3 className="section-title">Execution Plan</h3>
                    <ol className="steps-list">
                        {project.steps.map((step, index) => (
                            <li key={index} className="step-item">
                                <span className="step-number">{index + 1}</span>
                                <span>{step.replace(/^Step \d+:\s*/i, '')}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            <div className="card-section">
                <h3 className="section-title">Technical Requirements</h3>
                <ul className="requirements-list">
                    {project.requirements.map((req, index) => (
                        <li key={index} className="requirement-item">
                            <span className="req-icon">—</span>
                            <span>{req}</span>
                        </li>
                    ))}
                </ul>
            </div>

            {project.you_will_learn && project.you_will_learn.length > 0 && (
                <div className="card-section">
                    <h3 className="section-title">Learning Outcomes</h3>
                    <ul className="learn-list">
                        {project.you_will_learn.map((item, index) => (
                            <li key={index} className="learn-item">
                                <span className="learn-icon">•</span>
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {project.bonus_challenges && project.bonus_challenges.length > 0 && (
                <div className="card-section">
                    <h3 className="section-title">Advanced Challenges</h3>
                    <ul className="bonus-list">
                        {project.bonus_challenges.map((b, index) => (
                            <li key={index} className="bonus-item">
                                <span className="bonus-icon">+</span>
                                <span>{b}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {project.first_step && (
                <div className="first-step-box">
                    <span className="first-step-label">Initial Directive</span>
                    <p className="first-step-text">{project.first_step}</p>
                </div>
            )}

            {project.tech_stack && (
                <div className="card-section">
                    <h3 className="section-title">Recommended Stack</h3>
                    <p className="section-text">{project.tech_stack}</p>
                </div>
            )}

            <button className="try-again-btn" onClick={onTryAgain}>
                Generate Alternative Blueprint
            </button>
        </div>
    )
}

export default ProjectCard
