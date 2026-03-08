import { useState, useRef } from 'react'
import InputForm from './components/InputForm.jsx'
import ProjectCard from './components/ProjectCard.jsx'
import Loader from './components/Loader.jsx'

function App() {
    const [formData, setFormData] = useState(null)
    const [project, setProject] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    // This stores the mismatch warning message
    const [mismatchWarning, setMismatchWarning] = useState(null)

    // This tells us if we are currently checking for a topic mismatch
    const [checkingMismatch, setCheckingMismatch] = useState(false)

    // This is true when we are waiting for the user to decide after a mismatch
    const [waitingForUserDecision, setWaitingForUserDecision] = useState(false)

    // This is the AbortController — it lets us cancel the generate request
    // when the user clicks the Stop button
    const generateAbortController = useRef(null)

    async function generateProject(data) {
        // Clear any old results before starting
        setLoading(true)
        setError(null)
        setProject(null)
        setMismatchWarning(null)
        setWaitingForUserDecision(false)
        setFormData(data)

        // Create a new AbortController for this request
        // We store it in a ref so the Stop button can access it
        const abortController = new AbortController()
        generateAbortController.current = abortController

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: abortController.signal,
                body: JSON.stringify({
                    text:        data.text,
                    youtube_url: data.youtube_url,
                    difficulty:  data.difficulty,
                    tech_stack:  data.tech_stack,
                })
            })

            if (!response.ok) {
                let errorMessage = `Server error (${response.status})`
                try {
                    const errorBody = await response.json()
                    errorMessage = errorBody.detail || errorMessage
                } catch {
                    // empty
                }
                throw new Error(errorMessage)
            }

            let result
            try {
                result = await response.json()
            } catch {
                throw new Error('AI returned an unexpected response.')
            }

            setProject(result)
        } catch (err) {
            // If the user clicked Stop, err.name will be 'AbortError'
            // In that case we just clear the loading state quietly
            if (err.name === 'AbortError') {
                // Do nothing — user chose to stop
            } else if (err.message === 'Failed to fetch') {
                setError('Cannot reach the backend. Check connection.')
            } else {
                setError(err.message)
            }
        } finally {
            setLoading(false)
            generateAbortController.current = null
        }
    }

    // This runs when the user clicks the Stop button
    function handleStop() {
        if (generateAbortController.current) {
            generateAbortController.current.abort()
        }
    }

    async function handleFormSubmit(data) {
        setMismatchWarning(null)
        setError(null)
        setProject(null)
        setWaitingForUserDecision(false)

        if (data.text.trim() && data.youtube_url) {

            setCheckingMismatch(true)

            try {
                const timeoutController = new AbortController()
                const timeoutId = setTimeout(function() {
                    timeoutController.abort()
                }, 120000)

                const mismatchResponse = await fetch('/api/check-mismatch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    signal: timeoutController.signal,
                    body: JSON.stringify({
                        user_text:   data.text,
                        youtube_url: data.youtube_url,
                        tech_stack:  data.tech_stack,
                    })
                })

                clearTimeout(timeoutId)

                if (mismatchResponse.ok) {
                    const mismatchResult = await mismatchResponse.json()

                    if (mismatchResult.are_related === false) {
                        setMismatchWarning({
                            reason: mismatchResult.reason,
                            score: mismatchResult.similarity_score
                        })
                        setFormData(data)
                        setWaitingForUserDecision(true)
                        setCheckingMismatch(false)
                        return
                    }
                }

            } catch (checkError) {
                setCheckingMismatch(false)
                setError('Could not check topic match: ' + checkError.message + '. Please make sure the backend is running and try again.')
                return
            } finally {
                setCheckingMismatch(false)
            }
        }

        generateProject(data)
    }

    function handleGenerateAnyway() {
        if (formData) {
            generateProject(formData)
        }
    }

    function handleGoBack() {
        setMismatchWarning(null)
        setWaitingForUserDecision(false)
    }

    function tryAgain() {
        if (formData) generateProject(formData)
    }

    // This is true when there is something to show in the right panel
    const rightPanelHasContent = loading || checkingMismatch || error || project || (mismatchWarning && waitingForUserDecision)

    return (
        <div className="app">
            <header className="header">
                <div className="logo">
                    <span className="logo-text">DOit.</span>
                </div>
                <p className="tagline">Transform your recent studies into a structured, actionable project.</p>
            </header>

            {/* Two column layout — form on left, output on right */}
            <main className="main-layout">

                {/* LEFT SIDE — the input form */}
                <div className="left-panel">
                    <InputForm onSubmit={handleFormSubmit} loading={loading || checkingMismatch} />
                </div>

                {/* RIGHT SIDE — the output panel */}
                {/* It always takes up the same space as the form, with scroll inside */}
                <div className={`right-panel ${rightPanelHasContent ? 'right-panel-visible' : 'right-panel-empty'}`}>

                    {/* Show checking message */}
                    {checkingMismatch && (
                        <div className="mismatch-checking-box">
                            <span>🔍 Checking if your topic and video match... (this may take a few seconds)</span>
                        </div>
                    )}

                    {/* Show mismatch warning with two buttons */}
                    {mismatchWarning && waitingForUserDecision && (
                        <div className="mismatch-warning-box">
                            <span className="mismatch-warning-label">⚠️ Topic Mismatch Detected</span>
                            <div className="mismatch-score-row">
                                <span className="mismatch-score-label">Similarity Score:</span>
                                <span className="mismatch-score-value">
                                    {Math.round(mismatchWarning.score * 100)}%
                                </span>
                                <span className="mismatch-score-note">(needs to be above 70% to pass)</span>
                            </div>
                            <p className="mismatch-warning-reason">{mismatchWarning.reason}</p>
                            <p className="mismatch-warning-hint">
                                Your text topic and YouTube video do not seem to match closely enough.
                                You can go back and fix them, or generate anyway and see what comes out.
                            </p>
                            <div className="mismatch-warning-buttons">
                                <button className="mismatch-btn-back" onClick={handleGoBack}>
                                    ← Go Back and Fix
                                </button>
                                <button className="mismatch-btn-anyway" onClick={handleGenerateAnyway}>
                                    Generate Anyway →
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Show loader and stop button while generating */}
                    {loading && (
                        <div className="loading-area">
                            <Loader />
                            <button className="stop-btn" onClick={handleStop}>
                                ⏹ Stop
                            </button>
                        </div>
                    )}

                    {/* Show error message */}
                    {error && (
                        <div className="error-box">
                            <span className="error-label">Error</span>
                            <p>{error}</p>
                        </div>
                    )}

                    {/* Show the project result */}
                    {project && !loading && (
                        <ProjectCard project={project} onTryAgain={tryAgain} />
                    )}

                    {/* Show a placeholder when the right panel is empty */}
                    {!rightPanelHasContent && (
                        <div className="right-panel-placeholder">
                            <p>Your generated project blueprint will appear here.</p>
                        </div>
                    )}

                </div>

            </main>

            <footer className="footer">
                <p>Engineered with local AI infrastructure.</p>
            </footer>
        </div>
    )
}

export default App
