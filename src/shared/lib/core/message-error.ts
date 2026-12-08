/** Named `Error` subclass whose message is the user-facing copy. */
export function messageErrorClass(
  name: string,
  message: string,
): new () => Error {
  return class extends Error {
    constructor() {
      super(message);
      this.name = name;
    }
  };
}
