interface ControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
}

const SPEED_OPTIONS = [
  { label: "0.5×", value: 0.5 },
  { label: "1×", value: 1 },
  { label: "2×", value: 2 },
  { label: "5×", value: 5 },
  { label: "10×", value: 10 },
];

export default function Controls({
  isPlaying,
  onTogglePlay,
  speed,
  onSpeedChange,
}: ControlsProps) {
  return (
    <div className="glass-panel px-5 py-3 flex items-center gap-4 flex-wrap justify-center">
      {/* Play/Pause */}
      <button
        onClick={onTogglePlay}
        className={`control-btn ${isPlaying ? "active" : ""}`}
        title={isPlaying ? "Пауза" : "Воспроизведение"}
        aria-label={isPlaying ? "Пауза" : "Воспроизведение"}
        aria-pressed={isPlaying}
      >
        {isPlaying ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      {/* Divider */}
      <div className="w-px h-8 bg-white/10" />

      {/* Speed controls */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-stone-500 mr-1">Скорость:</span>
        {SPEED_OPTIONS.map((option) => (
          <button
            key={option.value}
            onClick={() => onSpeedChange(option.value)}
            className={`speed-btn ${speed === option.value ? "active" : ""}`}
            aria-pressed={speed === option.value}
            aria-label={`Скорость ${option.label}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
