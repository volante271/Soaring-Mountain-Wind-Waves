import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-horske-vlny',
    version: '0.1.0',
    icon: '🏔️',
    title: 'Horské vlny',
    description: 'Závětrné vlny nad horami: stoupání, dostup, řez, rotory a mraky z lineárního modelu.',
    author: 'Pavla Vrbová',
    desktopUI: 'rhpane',
    mobileUI: 'fullscreen',
    desktopWidth: 460,
    routerPath: '/horske-vlny/:lat?/:lon?',
    addToContextmenu: true,
    listenToSingleclick: true,
    private: true,
};

export default config;
