declare namespace chrome {
  namespace storage {
    interface StorageArea {
      get(keys: string | string[]): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
      remove(keys: string | string[]): Promise<void>;
    }
    const local: StorageArea;
  }

  namespace runtime {
    interface MessageSender {
      tab?: { id?: number };
    }
    function sendMessage(message: unknown): Promise<unknown>;
    function getURL(path: string): string;
    function onMessageAddListener(
      callback: (
        message: { type?: string; payload?: unknown },
        sender: MessageSender,
        sendResponse: (response: unknown) => void,
      ) => void | boolean,
    ): void;
    const onMessage: {
      addListener: typeof onMessageAddListener;
    };
  }

  namespace tabs {
    interface Tab {
      id?: number;
      url?: string;
    }
    function query(queryInfo: { active: boolean; currentWindow: boolean }): Promise<Tab[]>;
    function sendMessage(
      tabId: number,
      message: unknown,
      options?: { frameId?: number },
    ): Promise<unknown>;
    function create(createProperties: { url: string }): Promise<Tab>;
  }

  namespace scripting {
    interface InjectionResult {
      frameId?: number;
      result?: unknown;
    }
    function executeScript(options: {
      target: { tabId: number; allFrames?: boolean };
      func: () => unknown;
    }): Promise<InjectionResult[]>;
  }
}
