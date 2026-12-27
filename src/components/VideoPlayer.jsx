// src//components/VideoPlayer.jsx

import "../styles/components/videoplayer.css";
import "../styles/theme.css";
import ResilientVideo from "./ResilientVideo.jsx";

function VideoPlayer({ src, poster, project }) {
  const playbackProject = project || { url: src, thumbnail: poster };
  return (
    <div className="video-player">
      <ResilientVideo
        project={playbackProject}
        controls
        muted={false}
        preload="metadata"
      />
    </div>
  );
}

export default VideoPlayer;
