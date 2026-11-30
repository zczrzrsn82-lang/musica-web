export type RoutePath =
  | '/'
  | '/intelligence'
  | '/musica-room'
  | '/privacy'
  | '/community-guidelines'
  | '/terms'
  | '/admin';

export interface NavigateOptions {
  hash?: string;
}

export type NavigateFn = (path: RoutePath, options?: NavigateOptions) => void;
