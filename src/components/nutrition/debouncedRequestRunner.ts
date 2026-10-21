// Port lib/utils/debounced_request_runner.dart — chạy request sau [delay] kể
// từ lần schedule cuối (debounce) và bỏ qua kết quả cũ (stale) nếu đã có lần
// schedule mới hơn xen vào.

export class DebouncedRequestRunner<T> {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private generation = 0;

  constructor(private readonly delay = 400) {}

  /**
   * onResult/onError chỉ được gọi nếu đây vẫn là lần schedule mới nhất tại thời
   * điểm request hoàn tất. Lần schedule trước đó (chưa bắn) bị huỷ.
   */
  schedule(opts: { request: () => Promise<T>; onResult: (result: T) => void; onError?: (error: unknown) => void }) {
    if (this.timer) clearTimeout(this.timer);
    const gen = ++this.generation;
    this.timer = setTimeout(async () => {
      try {
        const result = await opts.request();
        if (gen === this.generation) opts.onResult(result);
      } catch (e) {
        if (gen === this.generation) opts.onError?.(e);
      }
    }, this.delay);
  }

  /** Huỷ lần đang chờ và vô hiệu kết quả của request đang bay. */
  cancel() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.generation++;
  }

  dispose() {
    this.cancel();
  }
}
