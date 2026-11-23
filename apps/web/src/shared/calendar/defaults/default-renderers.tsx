import type { CalendarRenderers } from '../calendar-types';
import { DefaultCell } from './default-cell';
import { DefaultDropIndicator } from './default-drop-indicator';
import { DefaultEvent } from './default-event';
import { DefaultResizeHandler } from './default-resize-handler';
import { DefaultResizeIndicator } from './default-resize-indicator';
import { DefaultResource } from './default-resource';
import { DefaultTimeLabel } from './default-time-label';

/** What the calendar renders for each slot the caller doesn't override. */
export const DEFAULT_RENDERERS: CalendarRenderers = {
  renderResource: (props) => <DefaultResource {...props} />,
  renderInterval: (props) => <DefaultTimeLabel {...props} />,
  renderCell: (props) => <DefaultCell {...props} />,
  renderEvent: (props) => <DefaultEvent {...props} />,
  renderDropIndicator: (props) => <DefaultDropIndicator {...props} />,
  renderResizeIndicator: (props) => <DefaultResizeIndicator {...props} />,
  renderResizeHandler: (props) => <DefaultResizeHandler {...props} />,
};
