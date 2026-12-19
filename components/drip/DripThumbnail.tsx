import React, { useMemo } from 'react';
import { DRIPS_MEMORIES_ENABLED } from '../../config';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import DripCanvas from './DripCanvas';

interface DripThumbnailProps {
  contentId: string;
  mediaFingerprint?: string;
  factionKey?: string | null;
  className?: string;
}

const DripThumbnail: React.FC<DripThumbnailProps> = ({
  contentId,
  mediaFingerprint = '',
  factionKey = null,
  className = '',
}) => {
  const descriptor = useMemo(
    () => deriveDripDescriptor({ contentId, mediaFingerprint, factionKey }),
    [contentId, mediaFingerprint, factionKey],
  );

  if (!DRIPS_MEMORIES_ENABLED) return null;

  return (
    <div className={`absolute inset-0 z-[1] ${className}`}>
      <DripCanvas descriptor={descriptor} compact data-testid="drip-thumbnail" />
    </div>
  );
};

export default DripThumbnail;