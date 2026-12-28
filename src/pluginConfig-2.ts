import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-horske-vlny',
    version: '0.4.0',
    icon: '🏔️',
    title: 'Mountain Waves',
    description: 'Lee waves over mountains: how high they reach, their shape, cross-section, wave clouds, breaking and rotors.',
    author: 'Pavla Vrbová',
    repository: 'https://github.com/volante271/Soaring-Mountain-Wind-Waves',
    desktopUI: 'rhpane',
    mobileUI: 'fullscreen',
    desktopWidth: 460,
    routerPath: '/mountain-waves/:lat?/:lon?',
    addToContextmenu: true,
    listenToSingleclick: true,
    private: true,
};

export default config;
