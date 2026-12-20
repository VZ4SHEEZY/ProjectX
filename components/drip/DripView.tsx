import React from 'react';
import type { DripDescriptor } from '../../utils/drip/types';
import { getDripRenderCapabilities } from '../../utils/drip/dripRenderTier';
import DripCanvas from './DripCanvas';
import DripOrganicCanvas from './DripOrganicCanvas';

export type DripRenderMode = 'auto' | 'svg' | 'organic';

interface DripViewProps {
  descriptor: DripDescriptor;
  mediaUrl?: string | null;
  className?: string;
  compact?: boolean;
  renderMode?: DripRenderMode;
  organic?: boolean;
  animate?: boolean;
  showPerf?: boolean;
  'data-testid'?: string;
}

const DripView: React.FC<DripViewProps> = ({
  descriptor,
  mediaUrl,
  className,
  compact,
  renderMode = 'auto',
  organic = false,
  animate = true,
  showPerf = false,
  'data-testid': testId,
}) => {
  const caps = getDripRenderCapabilities();
  const useOrganic =
    organic
    && renderMode !== 'svg'
    && (renderMode === 'organic' || caps.tier !== 'svg');

  if (useOrganic) {
    return (
      <DripOrganicCanvas
        descriptor={descriptor}
        mediaUrl={mediaUrl}
        className={className}
        compact={compact}
        animate={animate}
        showPerf={showPerf}
        data-testid={testId || 'drip-organic-canvas'}
      />
    );
  }

  return (
    <DripCanvas
      descriptor={descriptor}
      className={className}
      compact={compact}
      data-testid={testId || 'drip-canvas'}
    />
  );
};

export default DripView;