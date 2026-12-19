import { MousePointer2 } from 'lucide-react';
import interlock from '../../assets/interlock.webp';

export default function Interlock() {
  return (
    <div className="sculpture" aria-hidden="true">
      <img src={interlock} alt="" width="1320" height="1135" fetchPriority="high" />
      <span className="pointer freelancer"><MousePointer2 fill="currentColor" />Freelancer</span>
      <span className="pointer client"><MousePointer2 fill="currentColor" />Client</span>
    </div>
  );
}
