import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { start } from './runtime';

start(() => ({ modules: { react: React, 'react-dom': ReactDOM }, globals: {}, reset: () => undefined }));
