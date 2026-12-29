import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export function portraits(person) {
  return [...new Set([person.avatar, ...(person.profilePhotos || [])].filter(Boolean))];
}

export default function PhotoButton({ photos, index = 0, label, children, className = "" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={"photo-trigger " + className}
        aria-label={"Enlarge " + label} onClick={() => setOpen(true)}>
        {children || <img src={photos[index]} alt={label} />}
      </button>
      {open && <Viewer key={photos.join("|")} photos={photos} initial={index}
        label={label} close={() => setOpen(false)} />}
    </>
  );
}

function Viewer({ photos, initial, label, close }) {
  const ref = useRef(null);
  const [index, setIndex] = useState(initial);
  const step = delta => setIndex(i => (i + delta + photos.length) % photos.length);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog className="photo-viewer" ref={ref} aria-label="Full photo"
      onCancel={close} onClick={e => { if (e.target === ref.current) close(); }}
      onKeyDown={e => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}>
      <button className="icon photo-close" aria-label="Close photo" onClick={close}><X /></button>
      <img src={photos[index]} alt={label} />
      {photos.length > 1 && (
        <div className="row">
          <button className="icon" aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft /></button>
          <span aria-live="polite">{index + 1} / {photos.length}</span>
          <button className="icon" aria-label="Next photo" onClick={() => step(1)}><ChevronRight /></button>
        </div>
      )}
    </dialog>
  );
}
