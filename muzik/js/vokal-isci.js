import { sozsuz, tekKanal } from './vokal.js';
onmessage = ({ data: { L, R, oran } }) => { if (tekKanal(L, R)) return postMessage({ tek: true }); const wav = sozsuz(L, R, oran, p => postMessage({ p })); postMessage({ wav }, [wav]); };
