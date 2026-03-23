import { SONGS } from '../songs'

export default function SongLibrary({ onSelect, currentSong }) {
  return (
    <div className="song-library">
      <h2>Your Library</h2>
      <ul>
        {SONGS.map(song => (
          <li
            key={song.id}
            className={`song-item ${currentSong?.id === song.id ? 'active' : ''}`}
            onClick={() => onSelect(song)}
          >
            <span className="song-title">{song.title}</span>
            <span className="song-artist">{song.artist}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
