/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import CodeMirror, { type ReactCodeMirrorProps, type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { abc } from '../../lib/abcLanguage.ts';

interface CodeEditorProps extends Omit<ReactCodeMirrorProps, 'theme' | 'extensions' | 'ref'> {
  isDark: boolean;
  language?: 'abc';
  ref?: React.Ref<ReactCodeMirrorRef>;
}

/** The text editor for ABC and chord sheets */
export default function CodeEditor({ isDark, language, ...props }: CodeEditorProps) {
  return (
    <CodeMirror
      {...props}
      theme={isDark ? vscodeDark : 'light'}
      extensions={language === 'abc' ? [abc()] : undefined}
    />
  );
}
