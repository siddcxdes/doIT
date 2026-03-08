import { useState } from 'react'

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced']

// All tech options in one flat list — no categories shown to the user
const TECH_OPTIONS = [
    'Python', 'JavaScript', 'TypeScript', 'C++', 'Java', 'Go', 'Rust', 'R',
    'React', 'FastAPI', 'Django', 'Flask', 'Node.js', 'Express', 'Next.js', 'Spring Boot',
    'PyTorch', 'TensorFlow', 'Pandas', 'NumPy', 'Scikit-learn', 'Three.js', 'Redux', 'Axios',
    'PostgreSQL', 'MongoDB', 'MySQL', 'SQLite', 'Redis', 'Firebase',
]

function InputForm({ onSubmit, loading }) {
    const [text, setText]             = useState('')
    const [youtubeUrl, setYoutubeUrl] = useState('')
    const [difficulty, setDifficulty] = useState('Beginner')

    // Just a flat list of selected tech strings
    const [selectedTech, setSelectedTech] = useState([])

    function toggleChip(item) {
        if (selectedTech.includes(item)) {
            setSelectedTech(prev => prev.filter(t => t !== item))
        } else {
            setSelectedTech(prev => [...prev, item])
        }
    }

    function handleSubmit(e) {
        e.preventDefault()
        if (!text.trim() && !youtubeUrl.trim()) return

        onSubmit({
            text:        text.trim(),
            youtube_url: youtubeUrl.trim() || null,
            difficulty,
            tech_stack:  selectedTech.length > 0 ? selectedTech.join(', ') : 'Any',
        })
    }

    return (
        <form className="input-form" onSubmit={handleSubmit}>

            {/* --- Topic text area --- */}
            <div className="field">
                <label className="field-label" htmlFor="learn-input">
                    Core Subject <span className="required">*</span>
                </label>
                <textarea
                    id="learn-input"
                    className="textarea"
                    placeholder="Detail the concepts, frameworks, or theories you have just studied..."
                    value={text}
                    onChange={e => setText(e.target.value)}
                    rows={4}
                />
            </div>

            {/* --- YouTube URL --- */}
            <div className="field">
                <label className="field-label" htmlFor="yt-input">
                    Reference Source <span className="optional">(YouTube URL)</span>
                </label>
                <input
                    id="yt-input"
                    className="text-input"
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={youtubeUrl}
                    onChange={e => setYoutubeUrl(e.target.value)}
                />
            </div>

            {/* --- Difficulty --- */}
            <div className="field">
                <label className="field-label">Target Difficulty</label>
                <div className="pill-group">
                    {DIFFICULTIES.map(d => (
                        <button
                            key={d}
                            type="button"
                            className={`pill ${difficulty === d ? 'pill-active' : ''}`}
                            onClick={() => setDifficulty(d)}
                        >
                            {d}
                        </button>
                    ))}
                </div>
            </div>

            {/* --- Tech Stack --- */}
            <div className="field">
                <label className="field-label">
                    Tech Stack <span className="optional">(optional)</span>
                </label>

                {/* Flat chip grid — click to select, click again to deselect */}
                <div className="tech-chips-flat">
                    {TECH_OPTIONS.map(item => (
                        <button
                            key={item}
                            type="button"
                            className={`tech-chip ${selectedTech.includes(item) ? 'tech-chip-selected' : ''}`}
                            onClick={() => toggleChip(item)}
                        >
                            {item}
                        </button>
                    ))}
                </div>

                {/* Show selected items as a summary line when anything is picked */}
                {selectedTech.length > 0 && (
                    <div className="tech-selected-summary">
                        <span className="tech-selected-label">Selected:</span>
                        {selectedTech.map(t => (
                            <span key={t} className="tech-selected-tag">
                                {t}
                                <button
                                    type="button"
                                    className="tech-tag-remove"
                                    onClick={() => toggleChip(t)}
                                    aria-label={`Remove ${t}`}
                                >×</button>
                            </span>
                        ))}
                    </div>
                )}
            </div>

            <button
                type="submit"
                className="submit-btn"
                disabled={loading || (!text.trim() && !youtubeUrl.trim())}
            >
                {loading ? 'Synthesizing...' : 'Generate Project Blueprint'}
            </button>
        </form>
    )
}

export default InputForm
