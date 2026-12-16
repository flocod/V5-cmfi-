import { ModuleProvider, Modules } from '@medusajs/framework/utils';
import DikaloProviderService from './service';

export default ModuleProvider(Modules.PAYMENT, {
    services: [DikaloProviderService],
});
