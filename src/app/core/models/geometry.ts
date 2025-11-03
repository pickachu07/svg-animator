export type Point = {
  x: number;
  y: number;
};

export type LineGeom = {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
};

export type PolygonGeom = {
    points: Point[];
};

export type PathGeom = {
    d: string;
};

export type Geometry = LineGeom | PolygonGeom | PathGeom;