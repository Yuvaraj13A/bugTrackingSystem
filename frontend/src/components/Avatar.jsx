import { useState } from 'react';
import { getAvatarColor, getInitials } from '../utils/formatters.js';

export function Avatar({ user, size = 32, title }) {
  const [imgFailed, setImgFailed] = useState(false);
  const name = user?.name || 'Unassigned';
  const showImage = user?.avatarUrl && !imgFailed;

  return (
    <span
      className="avatar"
      title={title || name}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.36)),
        background: showImage ? 'transparent' : getAvatarColor(name),
      }}
    >
      {showImage ? (
        <img
          src={user.avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
