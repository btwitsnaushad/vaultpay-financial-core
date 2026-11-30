
import { Users } from "lucide-react";

function ClientDirectory({ clients, loading }) {
  return (
    <section className="content-card" id="clients">
      <div className="card-heading">
        <div>
          <span className="eyebrow">CLIENT DIRECTORY</span>
          <h2>Registered Clients</h2>
        </div>

        <span className="client-count">
          {clients.length} Clients
        </span>
      </div>

      {loading ? (
        <div className="empty-state">
          Loading clients...
        </div>
      ) : clients.length === 0 ? (
        <div className="empty-state">
          <Users size={32} />
          <strong>No clients registered</strong>
          <p>Registered clients will appear here.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client Name</th>
                <th>Email Address</th>
                <th>Account Type</th>
              </tr>
            </thead>

            <tbody>
              {clients.map((client) => (
                <tr key={client._id}>
                  <td>
                    <strong>{client.name}</strong>
                  </td>

                  <td>{client.email}</td>

                  <td>
                    <span className="status-badge paid">
                      Client
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default ClientDirectory;
