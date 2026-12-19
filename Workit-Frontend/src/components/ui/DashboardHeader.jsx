import { NavLink } from 'react-router-dom';

export default function DashboardHeader() {
  return (
    <nav className="tabs mb-6 border-b border-line" aria-label="Dashboard">
      <NavLink className="tab" end to="/dashboard">Overview</NavLink>
      <NavLink className="tab" to="/dashboard/gigs">Your gigs</NavLink>
      <NavLink className="tab" to="/dashboard/bids">Your bids</NavLink>
    </nav>
  );
}
