// Inverse of _tools/model/pack.py. Rebuild the original GLB in place on
// the worker thread. The image, scene description and padding are untouched.
function restore(buffer) {
  const jsonLength = new DataView(buffer).getUint32(12, true);
  const json = new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength));
  const {accessors, bufferViews} = JSON.parse(json);
  const scratch = new Uint8Array(Math.max(...bufferViews.map(v => v.byteLength)));
  for (const a of accessors) {
    const v = bufferViews[a.bufferView];
    const offset = 28 + jsonLength + v.byteOffset;
    const Word = a.componentType === 5126 ? Uint32Array : Uint16Array;
    const bytes = Word.BYTES_PER_ELEMENT;
    const values = new Word(buffer, offset, v.byteLength / bytes);
    const components = values.length / a.count;
    const passes = a.type === 'SCALAR' ? 1 : bytes - 1;
    scratch.set(new Uint8Array(buffer, offset, v.byteLength));
    for (let c = 0; c < components; c++) {
      let p = c * a.count * bytes;
      let x = 0, y = 0, z = 0;
      for (let i = c; i < values.length; i += components, p++) {
        let code = scratch[p] | (scratch[p+a.count] << 8);
        if (bytes === 4) code |= (scratch[p+2*a.count] << 16) | (scratch[p+3*a.count] << 24);
        x = (x + ((code >>> 1) ^ -(code & 1))) | 0;
        if (passes === 1) values[i] = x;
        else {
          y = (y + x) | 0;
          z = (z + y) | 0;
          values[i] = z;
        }
      }
    }
  }
  return buffer;
}

self.onmessage = ({data}) => {
  const glb = restore(data);
  self.postMessage(glb, [glb]);
};
