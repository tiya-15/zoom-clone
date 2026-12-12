import { useRef, useEffect } from "react";
import { MicOff } from "lucide-react";
export default function VideoTile({ person, self }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.srcObject = person.stream || null;
  }, [person.stream]);
  return (
    <div className="tile">
      <strong>{person.name}</strong>
      <video ref={ref} muted={self} playsInline autoPlay />
      <span>
        {person.muted && <MicOff size={15} />}
        {person.name}
        {self ? " (You)" : ""}
      </span>
    </div>
  );
}
