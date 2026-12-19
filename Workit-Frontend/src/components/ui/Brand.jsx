import { Link } from 'react-router-dom';

export default function Brand() {
  return <Link to="/" className="brand" aria-label="Workit home">
    <img src="/workit.svg" width="36" height="30" alt="" />
    Workit
  </Link>;
}
