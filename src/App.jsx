import { useEffect, useState } from 'react'
import cities from './cities.json'
import './App.css'

function shuffleCities(cities) {
  const shuffledCities = [...cities]

  for (let i = shuffledCities.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1))
    const temporaryCity = shuffledCities[i]
    shuffledCities[i] = shuffledCities[randomIndex]
    shuffledCities[randomIndex] = temporaryCity
  }

  return shuffledCities
}

export default function App() {
  const rounds = 10
  const [guess, setGuess] = useState('')
  const [shuffledCities, setShuffledCities] = useState(() => shuffleCities(cities).slice(0, rounds))
  const [roundIndex, setRoundIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [bestScore, setBestScore] = useState(() => {
    try {
      return Number(window.localStorage.getItem('cityguesser-best-score')) || 0
    } catch {
      return 0
    }
  })
  const [roundComplete, setRoundComplete] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [cityImage, setCityImage] = useState(null)
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [hintVisible, setHintVisible] = useState(false);

  const currentCity = shuffledCities[roundIndex]
  const gameOver = roundIndex >= rounds

  useEffect(()=>{
    if (!currentCity) return

    let isCurrentCity = true
    setCityImage(null)

    const cityName=encodeURIComponent(currentCity.name);

    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${cityName}`)
        .then((response) => {return response.json()})
        .then((data) =>{
            if (!isCurrentCity || (!data.originalimage?.source && !data.thumbnail?.source)) return
                setCityImage({
                imageUrl: data.originalimage?.source || data.thumbnail.source,
                articleUrl: data.content_urls?.desktop?.page,
                })
            })
            .catch(() => {
                if (isCurrentCity) setCityImage(null)
            })
        
    return () => {
      isCurrentCity = false
        }
    }, [currentCity]);
  

  const handleSubmit = (event) => {
    event.preventDefault()

    if (roundComplete) return

    const cleanGuess = guess.trim().toLowerCase()

    if (cleanGuess === '') {
      alert('Please enter a city.')
      return
    }

    const isCorrect = currentCity.acceptedAnswers.some(
      (answer) => answer.toLowerCase() === cleanGuess,
    )

    if (isCorrect) {
      const newScore = score + 100
      setScore(newScore)
      setFeedbackIsError(false)
      if (newScore > bestScore) {
        setBestScore(newScore)
        try {
          window.localStorage.setItem('cityguesser-best-score', String(newScore))
        } catch {
          
        }
      }
      setRoundComplete(true)
      setFeedback(`Correct! The city is ${currentCity.name}.`)
    } else {
      const nextWrongGuess = wrongGuesses + 1;
      setWrongGuesses(nextWrongGuess);
      setFeedbackIsError(true);

      if(nextWrongGuess >= 3){
        setRoundComplete(true);
        setFeedback(`The answer was ${currentCity.name}.`);
      } else {
        setFeedback("Not quite. Try another guess.");
      }
    }
  }

  const handleNextRound = () => {
    setRoundIndex(roundIndex + 1)
    setGuess('')
    setFeedback('')
    setFeedbackIsError(false);
    setWrongGuesses(0);
    setHintVisible(false);
    setRoundComplete(false)
  }

  const handleNewGame = () => {
    setShuffledCities(shuffleCities(cities).slice(0, rounds));
    setRoundIndex(0);
    setScore(0);
    setGuess("");
    setRoundComplete(false);
    setFeedback("");
    setFeedbackIsError(false);
    setWrongGuesses(0);
    setHintVisible(false);
  }

  if (gameOver) {
    return (
      <main className="app-shell">
        <header className="topbar">
          <div className="brand-and-best">
            <a className="brand" href="/" aria-label="City Guesser home">
              <svg className="brand-pin" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a8 8 0 0 0-8 8c0 5 8 12 8 12s8-7 8-12a8 8 0 0 0-8-8z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              CITY<span>GUESSER</span>
            </a>
            <p className="best-score">BEST SCORE <strong>{bestScore.toLocaleString()}</strong></p>
          </div>
          <button className="new-game-button" type="button" onClick={handleNewGame}>
            NEW GAME
          </button>
        </header>
        <section className="game-card game-result">
          <h1>Game complete!</h1>
          <p>Your final score: {score}</p>
        </section>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-and-best">
          <a className="brand" href="/" aria-label="City Guesser home">
            <svg className="brand-pin" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2a8 8 0 0 0-8 8c0 5 8 12 8 12s8-7 8-12a8 8 0 0 0-8-8z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            CITY<span>GUESSER</span>
          </a>
          <p className="best-score">BEST SCORE <strong>{bestScore.toLocaleString()}</strong></p>
        </div>
        <button className="new-game-button" type="button" onClick={handleNewGame}>
          NEW GAME
        </button>
      </header>
      <section className="game-card">
        <div className="card-top">
          <span>ROUND <strong>{String(roundIndex + 1).padStart(2, '0')}</strong> / {rounds}</span>
          <span>SCORE <strong>{String(score).padStart(3, '0')}</strong></span>
        </div>

        <div className="city-photo-frame">
          {cityImage ? (
            <>
              <img
                className="city-photo"
                src={cityImage.imageUrl}
                alt="City scene for this round"
                onError={() => setCityImage(null)}
              />
            </>
          ) : (
            <div className="photo-placeholder" role="img" aria-label="City photo is loading or unavailable">
              <span className="photo-caption">YOUR NEXT DESTINATION</span>
              <span className="photo-mark" aria-hidden="true">✳</span>
              <p>City photo loading…</p>
            </div>
          )}
        </div>

        {roundComplete && (
          <p className="city-reveal-text">
            This is {currentCity.name}, in {currentCity.country}. {currentCity.hint}
          </p>
        )}

        <form className="guess-form" onSubmit={handleSubmit}>
          <label className="visually-hidden" htmlFor="city-guess">
            Enter your city guess
          </label>
          <input
            id="city-guess"
            type="text"
            placeholder="Type a city name..."
            value={guess}
            onChange={(event) => setGuess(event.target.value)}
            disabled={roundComplete}
          />
          <button type="submit" disabled={roundComplete}>GUESS</button>
        </form>

        <p className={feedbackIsError ? "game-feedback game-feedback-error" : "game-feedback"} aria-live="polite">
          {feedback}
          {wrongGuesses > 0 && <span className="attempt-count"> {wrongGuesses}/3</span>}
        </p>

        <div className="round-actions">
          <button className="hint-button" type="button" onClick={() => setHintVisible(true)}>
            Hint
          </button>
          {roundComplete && cityImage?.articleUrl && (
            <a className="image-source-button" href={cityImage.articleUrl} target="_blank" rel="noreferrer">
              Image source
            </a>
          )}
          {roundComplete && (
            <button className="next-button" type="button" onClick={handleNextRound}>
              {roundIndex + 1 === rounds ? 'FINISH' : 'NEXT'} →
            </button>
          )}
        </div>
        {hintVisible && <p className="hint-text">{currentCity.hint}</p>}
      </section>
    </main>
  )
}
