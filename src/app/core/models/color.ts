export type SolidFill = {
  type: 'solid';
  color: string;
};

export type GradientFill = {
  type: 'linear' | 'radial';
  id?: string;
  stops: GradientStop[];
  angle?: number;
  cx?: number;
  cy?: number;
  r?: number;
};

export type GradientStop = {
  offset: number;
  color: string;
  opacity?: number;
};

export type Fill = SolidFill | GradientFill;