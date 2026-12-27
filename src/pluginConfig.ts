import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-horske-vlny',
    version: '0.2.0',
    icon: '🏔️',
    title: 'Horské vlny',
    description: 'Závětrné vlny nad horami: tvar vlny, stoupání, řez, mraky, lámání a rotory.',
    author: 'Pavla Vrbová',
    repository: 'https://github.com/volante271/Soaring-Mountain-Wind-Waves',
    desktopUI: 'rhpane',
    mobileUI: 'fullscreen',
    desktopWidth: 460,
    routerPath: '/horske-vlny/:lat?/:lon?',
    addToContextmenu: true,
    listenToSingleclick: true,
    private: true,
};

export default config;
