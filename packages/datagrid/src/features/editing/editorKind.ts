import type { Component } from 'solid-js';
import type { EditorKind as CoreEditorKind } from '@gridwise/core';
import type { CellEditorProps } from '../../types';

/** A column's editor: a built-in one, or the app's own Solid component. */
export type EditorKind = CoreEditorKind<Component<CellEditorProps>>;
