import Editor,{loader} from '@monaco-editor/react';
import * as monaco from 'monaco-editor/editor/editor.api';
import Worker from 'monaco-editor/editor/editor.worker.js?worker';

self.MonacoEnvironment={getWorker:()=>new Worker()};
loader.config({monaco});
export default Editor;
