import './Card.css'

function Card({ title, description, icon, onClick }) {
  return (
    <div className="card" onClick={onClick}>
      <div className="card-icon">
        {icon}
      </div>
      <h3 className="card-title">{title}</h3>
      {description && <p className="card-description">{description}</p>}
      <div className="card-arrow">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
      </div>
    </div>
  )
}

export default Card
