import { useEffect, useState } from 'react';
import { fetchMyAvatarBlobUrl } from '../services/userService';

export default function UserAvatar({ user, size = 36, radius = '10px', className = '' }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase() || 'EC';

  useEffect(() => {
    if (!user?.hasAvatar) {
      setBlobUrl(null);
      return undefined;
    }

    let cancelled = false;
    let objectUrl = null;

    fetchMyAvatarBlobUrl()
      .then((url) => {
        objectUrl = url;
        if (!cancelled) setBlobUrl(url);
      })
      .catch(() => {
        if (!cancelled) setBlobUrl(null);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user?.hasAvatar, user?.avatarUpdatedAt, user?.id]);

  if (blobUrl) {
    return (
      <img
        src={blobUrl}
        alt={`Photo de profil de ${user?.prenom || ''} ${user?.nom || ''}`}
        className={`flex-shrink-0 border ${className}`}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          objectFit: 'cover',
        }}
      />
    );
  }

  return (
    <span
      className={`eco-avatar ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        fontSize: size >= 60 ? '1.35rem' : '0.82rem',
      }}
    >
      {initials}
    </span>
  );
}
