import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="state" style={{ paddingTop: 90 }}>
      <p className="cap">404</p>
      <h3>No such page</h3>
      <p>That route doesn&rsquo;t exist. The live scores are a click away.</p>
      <Link to="/" className="chip is-active" style={{ marginTop: 6 }}>
        Go to live scores
      </Link>
    </div>
  )
}
