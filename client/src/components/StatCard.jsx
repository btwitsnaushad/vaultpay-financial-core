
// Dashboard statistic card
function StatCard({ icon, label, value, detail }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon">{icon}</div>
      </div>

      <strong className="stat-value">{value}</strong>

      <span className="stat-detail">{detail}</span>
    </article>
  );
}

export { StatCard };
