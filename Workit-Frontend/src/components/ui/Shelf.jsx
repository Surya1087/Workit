import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Shelf({ title, link, children }) {
  const rail = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  useEffect(() => {
    const node = rail.current;
    function update() {
      const start = node.scrollLeft <= 1;
      const end = node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
      setEdges(old => old.start === start && old.end === end ? old : { start, end });
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    node.addEventListener('scroll', update);
    update();
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', update);
    };
  }, [children]);
  const move = direction => {
    const [first, second] = rail.current.children;
    if (second) rail.current.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft) });
  };
  return <section className="shelf" aria-label={title}>
    <div className="shelf-heading">
      <h2>{title}</h2>
      {link}
      {!(edges.start && edges.end) && <div className="shelf-controls">
        <button aria-label={'Previous ' + title} disabled={edges.start} onClick={() => move(-1)}><ChevronLeft size={19}/></button>
        <button aria-label={'Next ' + title} disabled={edges.end} onClick={() => move(1)}><ChevronRight size={19}/></button>
      </div>}
    </div>
    <div className="rail" ref={rail}>{children}</div>
  </section>;
}
