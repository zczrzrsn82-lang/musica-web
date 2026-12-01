export type RoutePath =
  | '/'
  | '/intelligence'
  | '/musica-room'
  | '/privacy'
  | '/community-guidelines'
  | '/terms'
  | '/hotstuff';

export interface NavigateOptions {
  hash?: string;
}

export type NavigateFn = (path: RoutePath, options?: NavigateOptions) => void;
