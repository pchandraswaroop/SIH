declare module 'qrcode.react' {
  import * as React from 'react';
  export interface QRProps {
    value: string;
    size?: number;
    level?: 'L' | 'M' | 'Q' | 'H';
    bgColor?: string;
    fgColor?: string;
    includeMargin?: boolean;
    imageSettings?: any;
  }
  export const QRCodeSVG: React.FC<QRProps>;
  export const QRCodeCanvas: React.FC<QRProps>;
  const _default: any;
  export default _default;
}
