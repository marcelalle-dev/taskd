declare module 'passport-jwt' {
  export const ExtractJwt: any;
  export class Strategy {
    constructor(options: any, verify?: (...args: any[]) => any);
  }
}
