import { NavLink } from 'react-router-dom';

export default function DashboardHeader() {
  return (
    <nav className="tabs mb-6 lg:hidden border-b border-line" aria-label="Dashboard">
      <NavLink className="tab" end to="/dashboard">Your gigs</NavLink>
      <NavLink className="tab" to="/dashboard/bids">Your bids</NavLink>
    </nav>
  );
}
