export const getDocumentAsync = async (options?: {
  type?: string | string[];
}): Promise<{
  canceled: boolean;
  assets: Array<{uri: string; name: string; size?: number; mimeType?: string}> | null;
}> => {
  const doc = (globalThis as {document?: any}).document;
  const urlApi = (globalThis as {URL?: {createObjectURL?: (f: unknown) => string}}).URL;
  if (!doc || !urlApi?.createObjectURL) {
    return {canceled: true, assets: null};
  }
  return new Promise(resolve => {
    const input = doc.createElement('input');
    input.type = 'file';
    if (options?.type) {
      input.accept = Array.isArray(options.type)
        ? options.type.join(',')
        : options.type;
    }
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve({canceled: true, assets: null});
        return;
      }
      resolve({
        canceled: false,
        assets: [
          {
            uri: urlApi.createObjectURL!(file),
            name: file.name,
            size: file.size,
            mimeType: file.type,
          },
        ],
      });
    };
    input.oncancel = () => resolve({canceled: true, assets: null});
    input.click();
  });
};

export default {getDocumentAsync};
