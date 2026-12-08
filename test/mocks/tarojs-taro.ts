const store = new Map<string, unknown>();

const Taro = {
  getStorageSync: (key: string): unknown => (store.has(key) ? store.get(key) : ""),
  setStorageSync: (key: string, value: unknown): void => {
    store.set(key, value);
  },
  navigateTo: jest.fn((_options: { url: string }) => Promise.resolve()),
  showModal: jest.fn((_options: { title: string; content: string }) => Promise.resolve()),
  invokeNativePlugin: undefined as unknown,
  __store: store,
};

export default Taro;
