const VIDEO_ID = 'OjNpRbNdR7E'
// Looping a single video needs it to be named as its own playlist.
const SRC = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&loop=1&playlist=${VIDEO_ID}&playsinline=1`

/**
 * The music, in YouTube's own player. YouTube's terms require the player to stay
 * visible and at least 200px each way. Some phones need a tap on it to start.
 */
export function Music() {
  return (
    <iframe
      className="music"
      src={SRC}
      title="Music player"
      allow="autoplay; encrypted-media"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  )
}
