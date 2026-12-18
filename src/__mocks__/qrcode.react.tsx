import React from 'react';

type QRCodeProps = {
  value?: string;
  size?: number;
  level?: string;
  bgColor?: string;
  fgColor?: string;
  includeMargin?: boolean;
  className?: string;
  [key: string]: unknown;
};

const QRCodeSVG = ({ value, size, className, ...rest }: QRCodeProps) => (
  <svg
    data-testid="qr-code"
    data-value={value}
    width={size}
    height={size}
    className={className}
    role="img"
    aria-label={`QR code for ${value ?? ''}`}
    {...rest}
  />
);

const QRCodeCanvas = ({ value, size, className, ...rest }: QRCodeProps) => (
  <canvas
    data-testid="qr-code"
    data-value={value}
    width={size}
    height={size}
    className={className}
    role="img"
    aria-label={`QR code for ${value ?? ''}`}
    {...rest}
  />
);

export default QRCodeSVG;
export { QRCodeSVG, QRCodeCanvas };
