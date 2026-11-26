import { createApp } from 'vue'
import { defineMomarkElement } from '@momark/editor/element'
import App from './App.vue'

defineMomarkElement()

createApp(App).mount('#app')
