import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-horske-vlny',
    version: '1.1.0',
    icon: '≋',
    title: 'Mountain Gravity Waves',
    description: 'Gravity waves over mountains: how high they reach, their shape, cross-section, wave clouds and breaking.',
    author: 'Pavla Vrbová',
    repository: 'https://github.com/volante271/Soaring-Mountain-Wind-Waves',
    desktopUI: 'rhpane',
    mobileUI: 'fullscreen',
    desktopWidth: 460,
    routerPath: '/mountain-waves/:lat?/:lon?',
    addToContextmenu: true,
    listenToSingleclick: true,
    private: false,
};

export default config;
