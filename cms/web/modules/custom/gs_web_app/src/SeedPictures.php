<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\File\Exception\FileException;
use Drupal\Core\File\FileExists;

/**
 * Keeps seeded Website View pictures tied to the files committed in git.
 *
 * The importer copies seed pictures into public://gs/, which lives on each
 * environment's files volume. While a stored copy is still the untouched
 * seed picture, or that copy is missing, the committed module file is served.
 * A picture an editor replaced keeps its public file URL.
 */
final class SeedPictures {

  public const DIR = 'public://gs/website-view/';

  /**
   * Card pictures replaced in the seed => SHA-256 of the picture first shipped.
   */
  public const REPLACED = [
    'c:health' => '5ba924cd675e8cb7e898b5f672052ae0b7962d50cd9549cce6231c85dbd15ccc',
    'l:cp-fracking-cavern-field-etzel' => 'c5dbc0a13dc679831eb04634f1b010e9f769db6e186b2ab4efec7c4f48d25e34',
    'l:cp-global-waste-to-energy-plants' => 'b4b4c89c5f2fc0a10fd722a7b75f638f3b7b37ccac8f0b0930440c400d90d94d',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-h-rfi' => '5e5e3e064f95008e7f729af25c9a7e784b5f1584ff57ad70bfc70d07ee4530d8',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-v-rfi' => 'ea510e88a237ba4e1930bf1e1d80d76043304884668105c188577b612ac3ba40',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-h-rfi' => '70e64740a362836a844faa6e6984a85b44660cf2d6e12f4979f0191491ccaf24',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-v-rfi' => '41110188862d0151279c37707a5dae6788f44ff654f6c46a31a412553605cb10',
    'l:gibs-smap-l3-passive-day-soil-moisture' => 'a4bbdaa59f3d25ee92eb18839e2f24d28b36cff40565bd17d508da4d309db447',
    'l:gibs-smap-l3-passive-enhanced-day-soil-moisture' => '4a4cb6425ba49ecdb7d792f8702e6083af263ca1dff49c879a492f3f09bce7c4',
    'l:nc-tropical-cyclone-observed-track' => '322e25ae88e896de1e978de328714734c0845ed410f93e6d70d928cf2eb262d9',
    'l:usgs-1-0-week' => '602354b35acbc52c7fa6cce4bd9cfd7e06eb90c17f054f2bcb54b94fc5eb774a',
    'l:usgs-2-5-month' => '02a3b624110b984f1925255b088f09fec8fcddba638483aca80482f377ecff5c',
    'l:usgs-4-5-month' => 'ef526c25419b6063a8fd104a9a3229b48c9d9a64ff045b2cc741874d980fe13c',
    'l:usgs-4-5-week' => '9a2f7247ea74e65f7821d351ded6c2bb04cd3ed3de8ddbc65352a745035609b6',
    'c:livecams' => 'e54b274c391d26fc63e2796b80127b8e8fe371aad29ada91a351d85082b2bcd7',
    'l:gibs-modis-aqua-correctedreflectance-bands721' => '7678fde710e935a57662f72759c14e8877c300281755297004bf925368c7a335',
    'l:gibs-modis-aqua-correctedreflectance-truecolor' => '95599e3c0a39e732829016ee087184634b636b82f5e58dcdeda2dadcd997b871',
    'l:gibs-modis-aqua-surfacereflectance-bands121' => '952c5fb74154884b0d10c71431f9c240d36158b2502ac37411f377359183a0dc',
    'l:gibs-modis-terra-correctedreflectance-bands367' => '31c3f5c8ac170a2a878ae5fa10e960565ffe1cb8dc7f162e88cad89f8bd7d536',
    'l:gibs-modis-terra-correctedreflectance-bands721' => '1db1a9e18f3f5c11f92c20460d6a0333a0ffae5ba73c921f99bf8bbc99599a0f',
    'l:gibs-modis-terra-correctedreflectance-truecolor' => '92f0ab7e2cd7c0a544785a6def3aef93849504d6e2b02522839069a75dc91b6d',
    'l:gibs-modis-terra-surfacereflectance-bands121' => 'e7baeced957f79383068129072b5f689a43283f2429edbf5c73c20f54eb85eb7',
    'l:gibs-modis-terra-surfacereflectance-bands721' => 'd09a83b3822153711625d64ebff3ddbd6767c0127eb25716f75bb817d915fb0a',
    'l:gibs-modis-terra-surfacereflectance-bands143' => 'f1f277ddc2a611689d5361185c92b8632e7c8d5f12c6d508bda0ac220a9be86c',
    'l:gibs-viirs-snpp-correctedreflectance-bandsm11-i2-i1' => 'dd3b26a4086068cb7e7b6fc3cac8d3591484b2d50a6bc377813993af1d6cc6e6',
    'l:gibs-viirs-snpp-correctedreflectance-truecolor' => '4316aa552e9c7645aac6a71dcccae8f4559450d773e36ce2ea9a55ebdbe7285e',
    'l:nc-goes-visible-imagery' => 'a89ee9e21ae52b81998daf33952d2635e8b843c9347847a4229fe4ccf3e77202',
    'l:eum-fes-vis006' => 'a94491d143cbb23bcc39fad45abfcd21f7a8b84cd52075acb8ebe5c1fb2e70c2',
    'l:eum-iodc-rgb-natural' => 'c129ff40fba075334b73d2908216663bdda7b03fd17d166e574377e867b77fcd',
    'l:eum-iodc-vis006' => '5bc2363c94eb1550eecd8004807f6f727e9cd7472bc245015ff2cc33c918d1ea',
    'l:gibs-airs-precipitation-day' => '845568432978cbc33d9e3738ff5bdfe6839313c304b459fe1d2bd81d3d76b382',
    'l:eum-h63' => 'cfb6bfa839fc882839287c48d48dac4c326703e58258ea75432551384502f231',
    'l:gibs-airs-precipitation-night' => 'f1a785e6d448377b5e7581449ce5f2b2615fa18432f62343cbe8ab0343de9456',
    'l:gibs-amsru2-surface-precipitation-night' => '70f24de46fb217b189283c5af1644e191f5b8d8db265f20e05201ac30646d50a',
    'l:gibs-airs-l2-relativehumidity-700hpa-day' => 'c5ceec25abef074e1633da587ba3346f17376e09050a823a53b992aef48a3539',
    'l:gibs-amsru2-columnar-water-vapor-day' => '3a875bb9c9db58e4adc92a00b8904cd61b84ca49a7e2f13d029c7e6f278eecae',
    'l:gibs-modis-aqua-water-vapor-5km-day' => 'd72337b7ca1171651e1f93492e75d098af29c156e44f5cfe1b54bedf0f80daf4',
    'l:gibs-modis-terra-water-vapor-5km-day' => 'c8425e392aef49a15b745c7e9ec5b53915e26858cc1337adf60a40019304e284',
    'l:nc-global-wv' => 'bf00b84a8c04c3db23f01bdb34855c6913f7d60e5f4c00fe8f8cdfab2e5e877b',
    'l:nc-goes-water-vapor-imagery' => 'ad92577545bec532c098507fee523ba63b22e1ac839bd61d9373f69eb3a8a74c',
    'l:gibs-airs-l2-relativehumidity-500hpa-night' => '8e9198b53a6f5577a8d124be92b70e49b10f433c4860dbe3291cebbb910582ce',
    'l:gibs-modis-aqua-water-vapor-5km-night' => 'f9fa0d4dee6dfa4272568e8745d9ff7fc4d39586b92fcadb0d4425b5c1929879',
    'l:gibs-airs-l2-temperature-500hpa-day' => 'd9f3f10df0e26d138ef26ca6f46c114b8704af26e0e5d7c7b4ea8adf48f88893',
    'l:gibs-airs-l2-temperature-850hpa-day' => 'e7ab98d0577f79bfb8bdb7292814020c278ecc4bfa083788ddcf026ac92a3e1e',
    'l:gibs-mls-temperature-46hpa-day' => '723a7cbce1a6478a3caf0fdfc481bb689d0be9806c867363190cacf5c95c91c7',
    'l:gibs-airs-l2-temperature-500hpa-night' => '9d16b092dbc1f1577d42b922a3d3f7b793271887dbba362fc80063b3955fda50',
    'l:gibs-airs-l2-temperature-850hpa-night' => '56ecdc230464342fa7f0fa6485f1a94eb5003a645f31b1adcaf26212e2900d21',
    'l:gibs-mls-temperature-46hpa-night' => '3f7245d4d02ca03299559e723b3622df25ae0830968562633ce311cdcc545b3e',
    'l:gibs-modis-aqua-brightness-temp-band31-night' => '3bfeaf93f08650a65a7d0ac4ad485bc0f0c159f8e8b49bb180fb78dcaaad3c63',
    'l:gibs-modis-terra-land-surface-temp-night' => '74f072e54e731d1476cf5fde4d03b9ae95336fa600d2940d0b62538847f6dd30',
    'l:gibs-viirs-snpp-brightness-temp-bandi5-night' => '80c2a941c84a78ae073854531ebc78fa915aae66df6af02cb86db2f8b5f2b20e',
    'l:gibs-amsru2-cloud-liquid-water-day' => 'c6524e39b5caace051059d1836d87268f66f4fe1be6618bf0452661d5410043d',
    'l:gibs-modis-aqua-cloud-effective-radius' => '714810c4e718be247b6b43fc1b09675daa4f3484a2bc8ba1ff419fcddf92dac4',
    'l:gibs-modis-aqua-cloud-effective-radius-37' => '1fe1ca1259ae1f8ac04be4345476b09fa54956abf3a762d75aef6991c76e63ad',
    'l:gibs-modis-aqua-cloud-effective-radius-pcl' => '017aec2590a9f9779f4f88510cbd028567957c7746e49cd93b49f6f037d3aed3',
    'l:gibs-modis-aqua-cloud-optical-thickness-16' => '6f386322743bb0ac48807bf69873e9b27e40fc47dd2855225ac14bfd040a7b27',
    'l:gibs-modis-aqua-cloud-optical-thickness-pcl' => '57f9fef1d383991201c09742b9eaf5aa202688e99e627cf315acb0499cb0e0e5',
    'l:gibs-modis-aqua-cloud-phase-infrared-day' => '6ed4e09bff05a06f6bfc1bb5624a9ee6d0f1f0e338369caf7185656d1aa34bb6',
    'l:gibs-modis-aqua-cloud-phase-optical-properties' => '34f0cc523aae7b0f7bc366c260b27e1c431c4cb8a81ff216a6d3376a0803c5e1',
    'l:gibs-modis-aqua-cloud-top-height-day' => '75a45e36516972b822a2092d631f62120d8d744d218e72461c77f996f8656df4',
    'l:gibs-modis-aqua-cloud-top-pressure-day' => '80b498833d071f700393c4334f623e51568dc6fc37386ffa64b7b4655d3f0740',
    'l:gibs-modis-aqua-cloud-top-temp-day' => '2139afa57ae54d1902ccf9bb6a3454e24cb67c611abaee587f9158811b08966d',
    'l:gibs-modis-aqua-cloud-water-path' => 'b53fd7d48c9866be827d58cb5ca61e0f248b6fa7e8c112c0778e53b15626780e',
    'l:gibs-modis-aqua-cloud-water-path-pcl' => 'bda5a93d79ec19e2903f0dcc14fa545d3bc9cd7d8645859b7792be4472b211e9',
    'l:gibs-modis-terra-cloud-effective-radius' => '647c9c7b809a99fe67e65b0d3a1cf1bda7ceff239541971dd2b26a986741f304',
    'l:gibs-modis-terra-cloud-effective-radius-37-pcl' => '33d3d6d3956b014c048ce55527f66445f7802fb4f2093b6bd8c3ba89a7b95c5f',
    'l:gibs-modis-terra-cloud-effective-radius-37' => '43839e856d5298228e88fbbc8432d0cd20cec4b29d300da899068111273949d5',
    'l:gibs-modis-terra-cloud-fraction-day' => 'a1fba14b4d987d1c37d10b20028d3c51163af9be2f0e615e5e1a9649476cdb7d',
    'l:gibs-modis-terra-cloud-multi-layer-flag' => '6986cff204a88fd2c795634d709a2831135d318739ebdf7f6ecaeb4ea8707849',
    'l:gibs-modis-terra-cloud-optical-thickness-16' => '58dd9a02908949dbaca88f4d971c5430bfab372bd6dc7a50328e56db57f6c2b8',
    'l:gibs-modis-terra-cloud-optical-thickness-pcl' => '309d0f8075ea21e3084faa6fb5646fd2cb28c2092ed73019a66636d516dfd917',
    'l:gibs-modis-terra-cloud-phase-infrared-day' => '11fcd09989327f36c2367b76a315a1793be2df088fc648df274f32beb40867b3',
    'l:gibs-modis-terra-cloud-phase-optical-properties' => '9c2a7f053d0046eeeacaecefdc0eff5df847415161e7955443a4c414f07be772',
    'l:gibs-modis-terra-cloud-top-height-day' => '1ee511c716ad02afc3d059fb21f061860a9bb478083dd44bcb61b4d28076e60a',
    'l:gibs-modis-terra-cloud-top-temp-day' => 'f2d6332c801d195f28430029db7eba5528e10b4b0872d25ad3ed7813cce06615',
    'l:gibs-modis-terra-cloud-water-path' => 'e8bb7ca7498045d17c8f6975a62d70dd334bbdc79c30fe29efc76b1d4f0c75aa',
    'l:gibs-omi-cloud-pressure' => '5940037f6aaedcb3e674fac79e915cc361afcaed6e46892b4574f9782c9799e5',
    'l:nc-global-longwave-imagery-mosaic' => '861ba8b058e231484a530c8ca317ebd6dfcbc14b1a34d85ad20071c4f33c76a1',
    'l:nc-goes-longwave-imagery' => '06eb7291b950cd7b224e40c849bd2ce1f2ea594830bcaea9d0a05a7900479439',
    'l:eum-fes-rgb-convection' => '23b537361a9e80163792f8a3e91d729ae3da2e16e02eee8ffa8071108738a93f',
    'l:eum-fes-ir108' => 'c139e867795f469615ac3440adaa76321c267e9cff309f63adbdb0294b1d821f',
    'l:eum-iodc-cth' => 'a00939399c86984e3e9c1f55b3a1d2647c79c962cdf0426853805212211a32a7',
    'l:eum-iodc-rgb-microphysics' => 'aceb256188554b1e268e4d53c8d307ab2a4bb9bc8aed9a99e028a91b3bbe8a62',
    'l:eum-iodc-ir108' => '7d2faa616327ae13354c940efd88538b565a8ce4ea0a2c90daa1f58fad0adcc8',
    'l:gibs-amsru2-cloud-liquid-water-night' => '678a3f02c656476c2308fa917502736127e872b165265ff1a5a60f36802764c8',
    'l:gibs-modis-aqua-cloud-fraction-night' => 'ca08aaa648c8fb31b4d89732cd7407e98c48139665c7d45143f0aa4539cb26d0',
    'l:gibs-modis-aqua-cloud-phase-infrared-night' => '91e225941dc58da54dd4d4f367e261baefccada77964a0e96aebd14113414909',
    'l:gibs-modis-aqua-cloud-top-pressure-night' => 'aa7e49740965fe63b801a8e565b710d54ad90a8915ab86a633bb03a1e5871ca1',
    'l:gibs-modis-terra-cloud-phase-infrared-night' => '620a991bb13151d0de26bc34ba180dd1799b89c6e6de59ac34f4c67f03cb941a',
    'l:gibs-modis-aqua-ndsi-snow-cover' => '82eab0fe810a4a9b1b34e2ea259b9ce21af3567f93f2f377e6765905c80b93c9',
    'l:gibs-smap-l4-snow-mass' => '3186232c5326dc1ddd1310c6579cd6f1998991d88a634011912e82b2767851d0',
    'l:eum-iodc-rgb-snow' => 'bfdf7bd9705d48ffa8a9cd6a729c0f53f15dd82383751b86a59bc3f0ee1d677c',
    'l:gibs-amsrue-ocean-wind-speed-day' => '7862cec7e4c9035cb256f9636cd1e7c20e11663a90517b0ad44d4ae518827160',
    'l:gibs-ghrsst-l4-mur-sea-surface-temperature' => '5f80c07e1ef94a8393b5c53633d86af526c4fa491a6026052f03788b15221441',
    'l:gibs-modis-aqua-l3-sst-thermal-4km-day-daily' => 'b2b5f7dd28ddbe1efe89d2b74fba6448c33b7e4595f6dcb49643ce441c894741',
    'l:gibs-modis-terra-l3-sst-thermal-4km-day-daily' => 'd75ec724cc3d644e895aae820ace57acb732fe5b4435b99c7ed60a20a63959ed',
    'l:gibs-modis-terra-l3-sst-thermal-9km-day-daily' => '2c6943ccf59bee25c646cea3637542bf8f69810a94d913ed977967156f622d3e',
    'l:gibs-modis-aqua-l3-sst-midir-4km-night-daily' => 'dc3b84e70fc6a64cfe2d38e724806a6fa22a7843c3856a272b5ef8495ec9b365',
    'l:gibs-amsru2-sea-ice-concentration-25km' => 'e24bfc5196a8fb650c2ccec3a5cdf8ca21e0c2cda0e917d977300136fae6af6b',
    'l:gibs-modis-aqua-ice-surface-temp-night' => '403781491a4f79c357f9c65932b8edea5cd43452fe64a41b2ffef47c8eff4a6c',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-h' => '822bf26f0d81e359e0b943e94a5411a72ca64d031cb77d358a14ebec8668a723',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-v' => '1202afc0f3fc2e5b3d64ec80c425d0b459bca224b2f4ebe05493311319fc3961',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-h-qa' => 'cc5cf26570c63e16b14725f5ab1dd058e4cdfec0a9d17a8bbdade7ac8addaa05',
    'l:gibs-smap-l1-passive-brightness-temp-aft-h-qa' => '81c6cd170b14921cb98431adc08e8662b68b46d6e6872a3d6ce82a59b2f7b0da',
    'l:gibs-smap-l1-passive-brightness-temp-fore-v-rfi' => '01e4c664cf9bf4c1859bc1b4ea7346424be2502a15c130391252516d9b3fea4b',
    'l:gibs-smap-l4-analyzed-root-zone-soil-moisture' => 'fb3e7e6fb813d5ea336c70a020097f7f57e9e19df612b253533a19ff4476b1e4',
    'l:gibs-smap-l4-analyzed-surface-soil-moisture' => '271eaa93b591c23c16e0e9ea6c2d96ba4a4a3493c6fcf413b40b25183c2fed9c',
    'l:gibs-smap-l2-passive-enhanced-day-soil-moisture-option3' => 'ed381e127d0554a1500d11f05aa7d95d0a6413553ecc37a3e187f66bebfd7fa5',
    'l:gibs-smap-l2-passive-enhanced-night-soil-moisture-option3' => 'a1cff18b958c3e1e834af0358b7859b003ac5d9ef95c7b94f33e1d6489182953',
    'l:gibs-modis-terra-l2-chlorophyll-a' => 'f7d3930549d66691d033d221836421326f42dc5569af2c12b7afab3a9fdd767a',
    'l:gibs-airs-prata-so2-index-day' => 'ee5411f479a17a4e3c9687873a8d05de4e41f2abc9404dd862ca5d1b58ca6679',
    'l:gibs-mls-so2-147hpa-day' => '6fc03bfd4293a4af8768b8533107ae0230bbb5a20473fea1289968efbb75cac7',
    'l:gibs-omi-so2-middle-troposphere' => '4903ecff60d89bc3d6193a992420477ba1591055748ca7960a7a14bc467845d2',
    'l:gibs-omps-so2-lower-troposphere' => 'c945ac5328a322feceb1d74578a8f0a1d0b6e3c17f2156c93b7688b1e8958b05',
    'l:gibs-omps-so2-middle-troposphere' => '2652a9b12f98e703b56ef199e93f816ec6ecd636f7653f8a2fe97d5a256ef22a',
    'l:gibs-omps-so2-planetary-boundary-layer' => 'eedfd7cbba115eddf8b282b052444f2f3c87f42cffa15c5f2a584495102e413a',
    'l:gibs-airs-prata-so2-index-night' => '77a655a842ffc44d84afe32828af1284757664e410d514d01ea4b1f663612167',
    'l:gibs-mls-o3-46hpa-night' => '3ddceaa3859d398be70120bda87b8d6d11c606c426eb43581b93ae6842d86c5d',
    'l:gibs-modis-aqua-aerosol' => 'ed3f41821a57602cc6d4ba303ebf4394cc45927f5215ff0166009b173692fed4',
    'l:gibs-modis-aqua-aod-deep-blue-land' => '5fbc37ca29cdc2cf89385d3f6f93d32c089179b2faee8e062f0ca93d577bb5a2',
    'l:gibs-modis-terra-angstrom-exponent-land' => '84a00e4bb81e933ea03bed9e01d331ce1d7461a5d47848ff8b0831075005af20',
    'l:gibs-modis-terra-aod-deep-blue-land' => '81d6d7e2e1ca40a43d5d9720deb47abe8a251f99a5eeaf9fdefdb033b44a830b',
    'l:gibs-modis-terra-aod-deep-blue-combined' => 'b3b79a23876cae464caba8b17c8f2682318ba2123765a5c597d40aeddc0bcc2d',
    'l:gibs-modis-combined-value-added-aod' => 'a7c92dea136f0a53082f382ffce6f6202a8798faccb125547c4232ae941e77d7',
    'l:gibs-omi-absorbing-aerosol-optical-thickness-mw-388' => '6ce5cb945ab9460b17af19f36fea9c4f60825119dc0150f7a9c283bc91b3a7d2',
    'l:eum-iodc-rgb-dust' => '4ecaed1fab887a500f7d15732e69e89fa9d010a0e2565bdd41e18acc0b7ed6fa',
    'l:eum-iodc-rgb-fog' => 'a8b52514fda20e19f7f4cd229c79ad0be0db2c64525ab2406c63d69a9ba4dcbc',
    'l:gibs-modis-aqua-surfacereflectance-bands721' => 'fdfe270d40f44a25accba515abea13c760696daa14742e2780921edc5c16368c',
    'l:gibs-modis-aqua-surfacereflectance-bands143' => '732385ab9de72ba1e9512d98ac1b3bca92a6693f59cf9d500dadea63e5d9aa91',
    'l:gibs-viirs-snpp-correctedreflectance-bandsm3-i3-m11' => '1b384d17eece320a28b779fd78f7ca331cdaa8c1ef8d5698898201cc8b0d4fd5',
    'l:nc-global-visible-imagery-mosaic' => '17b36115aebd9db20fcb6ba0d33a0e1f45e44f7df83c7d9bacf15d51d23572fa',
    'l:eum-fes-rgb-eview' => '771d3bf45ad0a6afeb9e06543f06d4052fb065fd96ce58c26ff12c8ebe9d77fc',
    'l:gibs-viirs-snpp-daynightband-encc' => 'be2be6ecd2ed9dda340099cfb6b209241b27b9a706c6c44e7eecdf65ba9f36fa',
    'l:gibs-airs-l2-relativehumidity-500hpa-day' => '31473032ec5b4c29f7ef56e51ee2f973c338d0faf6bee309e460dbd191e32837',
    'l:gibs-airs-l2-relativehumidity-850hpa-day' => 'b98216e546cbfa0a10405ed941d9518ae4ef7affda4a77b97847edcb4f9e34c5',
    'l:gibs-mls-h2o-46hpa-day' => 'c3193e3a01f18006fcf3b5ed5c5547c266180dbafd96fef438d8dc9b43b8cf51',
    'l:eum-fes-wv062' => '88207a7ca59b880e66e0ad3576429543dc35c43009575f5b0665a648381601b3',
    'l:eum-iodc-wv062' => 'deda0d932d58a5e30196f88435e9b59bd34b7f519476a58d79bf8e753657c2b6',
    'l:gibs-airs-l2-relativehumidity-700hpa-night' => '043c89f2d6a57fb2ce96486befb5e99f5cb6337f00f82135a4a30ca3bd656203',
    'l:gibs-airs-l2-relativehumidity-850hpa-night' => '9b2b6ae350e72ac0cb007f469948252dca74a7ad5a65edcd24565b68f0ae46d6',
    'l:gibs-airs-l2-temperature-700hpa-day' => 'e87b780e4b55a8b40e9eef0be954e9b81081ab99914ed6b4bbcaa47da2387669',
    'l:gibs-gmi-brightness-temp-asc' => '20ae79fde5bac242c447ffe1bf1ffdc88883f51396902a230299ec1c0ba76bdc',
    'l:gibs-modis-aqua-brightness-temp-band31-day' => '02081db59f8300f22085edd1c2209e7d18e82e9fdb03466c76f71c3faa1c1373',
    'l:gibs-modis-aqua-land-surface-temp-day' => 'd3dcc45a790351db35feabdabb34a00ee80048618fb1748267d0981cb49426ad',
    'l:gibs-modis-terra-brightness-temp-band31-day' => 'cc151bbc689779304118a1847cef42be7a29bbf470600054d2da045c270ddbad',
    'l:gibs-airs-l2-temperature-700hpa-night' => 'b05ec1967600799b0cc0ca0f32e8c947b3ccf2eaf84b31bd6a0f45e64a7e514e',
    'l:gibs-modis-aqua-land-surface-temp-night-tes' => '279e47b7863ec84b188a5a446067de669feb45c2d5e0620807b47f77df14b36a',
    'l:gibs-modis-terra-brightness-temp-band31-night' => 'a3c9288cf0347fd8f213b14c856f78dccf31891a9c9ecdb425e0741539bab00a',
    'l:gibs-amsru2-snow-water-equivalent-daily' => '81e3b38e4255e4403deee3c4018551808f65765136bb83185d8f3e59e0c87ab2',
    'l:gibs-modis-terra-ndsi-snow-cover' => 'b2819e6a93a6f49a89280d007ddc2ecdd9bbcec14f297c93e964ca387b5f757c',
    'l:gibs-amsru2-surface-precipitation-day' => '730e64326f67a67e803c5611541cfc301b7af579b2dd793417b1145a1a664312',
    'l:gibs-gmi-precipitation-rate-asc' => 'bf283add96cb60cd030e4ba6e8286b3bd620e02b3987adc826d3076126c26ceb',
    'l:gibs-gmi-precipitation-rate-dsc' => '38efe85f22b79505b832eb61e203012f70a63f4dcab9767212954414276db0ca',
    'l:gibs-imerg-precipitation-rate' => 'b14015dbe4ad8b7e4ecde4eba9a8d9a020ac6aad50928fbf032744e7a14b856b',
    'l:gibs-amsrue-ocean-wind-speed-night' => 'bfcd3ce2d172c9e017a38be421d0301e4f0e11529a87f6cbf92cf29c399b32e9',
    'l:gibs-modis-aqua-cloud-effective-radius-37-pcl' => '0fa8fff989bdc90ec4c747d434c1da0f9136d825683267c3f7659c93416a8d70',
    'l:gibs-modis-aqua-cloud-fraction-day' => '66d22ec25208d809427fd2b9481b7c1e83d76833a3a0cdf084319794346ed373',
    'l:gibs-modis-aqua-cloud-multi-layer-flag' => '798a8116a348685b494875cb06e8ad14fefcbb57910071d104a3b1ff9c4c7bfc',
    'l:gibs-modis-terra-cloud-effective-radius-pcl' => '2145a05363dba0ce679e66cef41a8339edb5dc6d624c23f4cde79d93a3c4de22',
    'l:gibs-modis-terra-cloud-top-pressure-day' => 'c6acd6b773259799243aaf48e9507177ccd47bca2c0285b22078366bb901e803',
    'l:gibs-modis-terra-cloud-water-path-pcl' => 'ddcc76088d06f2d1b8985d782300d5a57f7db8b86d85e494303454ad6ebe28eb',
    'l:nc-global-shortwave-imagery-mosaic' => 'd4ef6e38b3cc203972d355fc5cc2efe8715ca3e2d12f0afb2d8fbd8ade1282af',
    'l:nc-goes-shortwave-imagery' => '724f580dc7a22890395992d884adc03dab753033668002764295b4f17b1d9131',
    'l:eum-fes-rgb-airmass' => 'c339f912e59da59aa2a3e0f76156e59fd8a72c92131c3d1130c11fd2d4b829f5',
    'l:eum-fes-clm' => '906a30ac2eefe8f63bd2f777f8e5063fe1c52c182c7cc29548edb5b7858c490d',
    'l:eum-fes-cth' => '7e0b59f60f3c2c30ab567ed97d1a9ec962487c0c5496e399b417295c66672f93',
    'l:eum-fes-rgb-microphysics' => '0c27b2d31a705508c14ea8045d2763de25d1d08040b05e9a58c486c4b46ef053',
    'l:eum-fes-ir039' => 'fbca7dc4303583ff83252b026fd0685dbd253ccdf26ebf4864d4c6c3e0a689ea',
    'l:eum-iodc-rgb-airmass' => '8dd88702711d632c50993f94c59dfc9aa5383c5065b54b09c1bf89e4f9dc2d77',
    'l:eum-iodc-clm' => 'aacc78044962e37667240744983b45d3cdaf3be526b0d190c5388dd11ed250c1',
    'l:eum-iodc-rgb-convection' => 'd00e2c713ba185bc4e0d2dc644b160b22656f9829b1804ed2fc436af17649207',
    'l:eum-iodc-ir039' => '837edfbc4b2511aa58ceab8a369e54409e118f158b38cd75144df65751f7fbda',
    'l:gibs-modis-aqua-cloud-top-height-night' => '57389a93c8cac3913277deb4c5cc1db0b12ad9816e036e524c7279425e220683',
    'l:gibs-modis-aqua-cloud-top-temp-night' => '75a6e495848dcefa25e70e755e691db8a6685ec82802f903c2e97b7154f6bcd6',
    'l:gibs-modis-terra-cloud-fraction-night' => 'e434f4d2dcaaf6a2001273d1d403f31b0ab98a5ee80d788d282b0e4e73b0c941',
    'l:gibs-modis-terra-cloud-top-height-night' => '7ec03014f844333df6fc0ec241e14d6e6ba101ea3e22c12d6bd9583505311af7',
    'l:gibs-modis-terra-cloud-top-pressure-night' => 'e34b4f0b64c520fdbbe029526bf6c8d5364f172d498e35b8d75411de682f486e',
    'l:gibs-modis-terra-cloud-top-temp-night' => 'a033b77f7c9232c2374f7f9480ff1e9841e2e453c8e21c634e88d43530ea4b79',
    'l:gibs-modis-aqua-ice-surface-temp-day' => 'ce32c79860708339386f241ddc3162080e50904d4c60153dc2e1ffbef01153d8',
    'l:gibs-modis-terra-ice-surface-temp-day' => '3a771f6bdb3ffba6ca91db7e7dfe070c0a10f3624a305f7a842c4dac159dc8cd',
    'l:gibs-amsru2-sea-ice-brightness-temp-6km-89h' => 'ba92dc8747f9bf98435a01d69b0e0abf25101be0e6a2ae827c610baa5c3195b1',
    'l:gibs-amsru2-sea-ice-brightness-temp-6km-89v' => '1f71c4dd75d50d0863a883123f2b2c8d2f52834956bb1a3ac3dfedf840280da8',
    'l:gibs-amsru2-sea-ice-concentration-12km' => '49f032078022265e07dd87fdfc6877edbf0059874d7c659b4e7adf9bea995a6c',
    'l:gibs-modis-aqua-sea-ice' => 'b436c999cb62203498ddfe4628a6b98a1e6e4e7551e23a356cbcc9318ae2ef7d',
    'l:gibs-modis-terra-sea-ice' => '69cae89ec2017c40e496f0e5b1ca69a1a8058c8a208d1d618055ef0683031458',
    'l:gibs-modis-terra-ice-surface-temp-night' => 'b2ac0b994e1e0be3c44e26d11cef44a95826ceb640c6e010781c2e9b997c730f',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-h' => 'a8968ccda30b7f4b092e06c3b8912783357262148acb5fa8aeb1734d2dbcd8d6',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-v' => 'bdfec7dc8e030df12ef7315634ca384d91ef5a7a1005b977acf4b64973371c61',
    'l:gibs-smap-l1-passive-brightness-temp-aft-h' => 'be01f8e8c0e90fc09005050c96819205b29ab0220a09a00235c4c67463e19583',
    'l:gibs-smap-l1-passive-brightness-temp-aft-v' => '08040a1193dd9002aa09582bc7eb34092a8f9b022a6ed955888d93663a75bb09',
    'l:gibs-smap-l1-passive-brightness-temp-fore-h' => 'b814cdd4c40bc8b1cd653801f008190536914f7283094e70e4014cfcd0425ffc',
    'l:gibs-smap-l1-passive-brightness-temp-fore-v' => '3537f5554d21d10cac26f65ce353539ec3998428a818bc200e00cb12a1912998',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-v-qa' => '76b0bfd8c8cc22914261f0a4dfb8fd8ed29f5c330afd9cfab71d4f78d577d77b',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-h-qa' => '6a570af899f6da9bf63c818002290d4abfc7c2dae967c633502ce9c9cbf9bd36',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-v-qa' => 'c54896bcc022225d8521730e467e7b045a32744e81989cf33f1f6d07d9c2907a',
    'l:gibs-smap-l1-passive-brightness-temp-aft-v-qa' => '4ecc6b08e6915397b01ce1f1e598ff39d38de6f682a342d6dbe9f78a9f52ed46',
    'l:gibs-smap-l1-passive-brightness-temp-fore-h-qa' => 'e2904aa9d27f2fdd8db667b9dd1f1a130236ff7263908a84690d95456c55dc19',
    'l:gibs-smap-l1-passive-brightness-temp-fore-v-qa' => '98b02b40ff100160acad95580659be12289274abec406e63515447640e957d6a',
    'l:gibs-modis-aqua-l2-chlorophyll-a' => 'c39510502f8d40672b84420fabd55086592360f04ba9fc474148adc57ee8a792',
    'l:gibs-modis-aqua-l3-sst-thermal-9km-day-daily' => 'cf3b7737076cad150d7bf683a94b09b955287cd28a521f02d831a6c9bdb795e8',
    'l:gibs-ghrsst-l4-mur25-sea-surface-temperature' => '8992cc901364c4b7b91d6950b4532f0216540acde371bee3d57cb507c0bc6193',
    'l:gibs-airs-l2-carbon-monoxide-500hpa-volume-mixing-ratio-day' => 'd1311142df875c28850792d9d9352bf0965de50c214082b5078a1a99753d0f25',
    'l:gibs-mls-co-215hpa-day' => '6875e38b693386ba936bf0eed2bfb698852be332d1193b5acd465c6331d446ad',
    'l:gibs-mopitt-co-daily-total-column-day' => '8199e490e451625be3502857c0c0f2351891cac0230ce9524cc696a7009c091e',
    'l:gibs-mls-hno3-46hpa-day' => '0e4c6d99d8db75d916c3497a23e46bffc744d88baad69b3f8210b9b79a2dac62',
    'l:gibs-mls-n2o-46hpa-day' => '396424ae9bbc9c7250e4e4116f9021bd8fc7efb76d09457ff0eee9309ce17518',
    'l:gibs-mls-o3-46hpa-day' => '532de152ade18f16b0a68643cb8d354d616871247303169e6ca490577451f0ec',
    'l:gibs-mls-hno3-46hpa-night' => '214b31aae9714494a20750727810bf86fa8e2232495d519d075dcdfd23bc3bab',
    'l:gibs-mls-n2o-46hpa-night' => '89c2387d7f19da18a1e8d80cd9fdbe1a85a9e61a7dd4f3362300b8fb04795a26',
    'l:gibs-mls-so2-147hpa-night' => 'ee75bfe523742ca338a81ad8da32f1411a30f67e229887ec0ff057595442a5a8',
    'l:gibs-modis-aqua-aerosol-optical-depth-3km' => '7abddce9d570bd0fade92240bfea49f08dcd77687188d15acf6544fed82aecfc',
    'l:gibs-modis-aqua-angstrom-exponent-ocean' => 'c3d87537d61b6bb236b8b3198bf2a325c33ffb04ed90c1cd6e80bf84eb9477ac',
    'l:gibs-modis-aqua-angstrom-exponent-land' => '7413068b4f71428226084ef87ade80baeb0ff601d955d116e351ef9cbb0b6b74',
    'l:gibs-modis-aqua-aod-deep-blue-combined' => '458381e88be0ff2d307410377abd09be8456eba1528cc14710449422e4d038ad',
    'l:gibs-modis-terra-aerosol' => 'f853af183b1dd4f41b3a2c2e7c71776dec9aa8e74e548b421a2eb69950e35fb2',
    'l:gibs-modis-terra-aerosol-optical-depth-3km' => '944b0fabe28739834db35a99f360c3eb39dcb009ffd9408cf89a7ee749ab64ba',
    'l:gibs-modis-terra-angstrom-exponent-ocean' => '7a27e5c5882341db5d25d66cacbefa86e88ae2d470e2bf1e92cc1245fcc873f7',
    'l:gibs-omi-aerosol-index' => '65bafdd768d835ffebcf129e96f8e6013142ebf720c5543c61e412cc80b65807',
    'l:gibs-omps-aerosol-index' => '4e6e8acc7fc7ce1695832d15bf41524d5ef14655aff244b218a5d0570a34b051',
    'l:gibs-omi-so2-lower-troposphere' => '2a6415a5a0e8611bf63047e37c3c04b57353dec3ba387242dd576065fced5d98',
    'l:gibs-omi-so2-planetary-boundary-layer' => '0838630f6c861db217c30b60cf251ab33f25f80c41f50f1f13b1bf5909e4508b',
    'l:gibs-omi-so2-upper-troposphere-and-stratosphere' => 'ab74fdc0d9b87a02bc5c00d31ae04e2b26d3f0b77ece9ee0ec987f4fd4f1fb29',
    'l:gibs-omps-so2-upper-troposphere-and-stratosphere' => 'e013f8f8b156ffc6dcff1e09d2066aed98dc99e2a574161bc889e3c4ad138eef',
    'l:eum-fes-rgb-ash' => 'be37b4397078ef9e13f5e11805a522bd1ae945adb995505d1ab83de055c28645',
    'l:eum-iodc-rgb-ash' => '1f6ef14d5139361dfe4f0d85f647fe16c454a67d280b49d541e07624ae446156',
    'l:eum-fes-rgb-dust' => '13ac6161f9f1a5ec6a99ad039132da9c7acb4c7ae956b27bc958824e9aa487cc',
    'l:eum-fes-rgb-fog' => '5cb640731609194794b5fee86248dcd5f706e62eff5b4253c8b3fe99967d6a97',
    'l:gibs-amsru2-columnar-water-vapor-night' => 'b62e75489fa56f0b04300b9897118e4bf1c48ccaaf3c67941839c7b10348efb9',
    'l:gibs-mls-h2o-46hpa-night' => '427959f94624cfdbe65bd3c25c6757d1fd56a809a95088b48653cef23354e1c2',
    'l:gibs-modis-terra-water-vapor-5km-night' => 'c6bc418b1385a73eaf08fad4e7ec30a6b43bb964596ea95543f126ebf4498732',
    'l:gibs-modis-aqua-l3-sst-midir-9km-night-daily' => '28044fe6092d3ae60b0df56bf28fa3f080ac64abab2f7503762af5d7cdfb34a7',
    'l:gibs-modis-aqua-l3-sst-thermal-4km-night-daily' => 'c03bc98b28c752fdb0a146db61203b031cdc39ab79fc6556e5a174ca142d3694',
    'l:gibs-modis-aqua-l3-sst-thermal-9km-night-daily' => '22d56471e3b2a47ce35f30cc088fcecb14215c6da4561779274706ff8f0e1cab',
    'l:gibs-amsrue-soil-moisture-npd-night' => '024d999b903aa24c1a756f2d26f321f7590a0b2367bae4d932c5337f0cb188fa',
    'l:gibs-airs-l2-carbon-monoxide-500hpa-volume-mixing-ratio-night' => '1df5f6e433ae2e4982db081909dd55d6ea8a99957bbf1717ac2dd9c0b4bd710b',
    'l:gibs-modis-terra-land-surface-temp-day' => 'd27650dd6dbed45b7a9860ade44314ef3f6259ee1b6c926133c3ab9ae21ea4fd',
    'l:gibs-viirs-snpp-brightness-temp-bandi5-day' => '517442ff39a59f845a297a0fb0f4438ab731f7004426720c12adfb99ac478a47',
    'l:eum-fes-rgb-natural' => 'e54e87c8b0009f0d57130abc7d6693e4766ae9a638afe9ed8a653f83218760f3',
    'l:eum-iodc-rgb-eview' => '8e0a60df6725d8e6e5a795a051c44c71e5846d33ec7f55098a2eee27e75fe25f',
    'l:eum-fes-rgb-snow' => 'f57ef521d8d0f42b1a7c8693a5cd09f59950837cd0abffa4a40a28eb55a06276',
    'l:eum-h60b' => '9bb421c14761eadec599fd085948baa6c41cb86b024fa8a784a1294b3e79c95e',
    'l:gibs-omps-ozone-total-column' => '3d6e36b4d65eb193aeee03719c68f0752005231a47aaf5b175bcdc79c1550702',
    'l:gibs-smap-l1-passive-brightness-temp-aft-h-rfi' => '8f5df9385c6f20556fdea14e1c09155e0f4d8c2b238fa0a4bf9fd7c67362dc12',
    'l:gibs-smap-l1-passive-brightness-temp-aft-v-rfi' => '3ffe0d168bb03342b2ac3193a17c0d8849620cf1a36b594d934469804db4dd1a',
    'l:gibs-smap-l1-passive-brightness-temp-fore-h-rfi' => '819323f6f2a474b414edc01e520a113c29ee4cf632d2b5b875b0a756f7e6e954',
    'l:gibs-amsrue-soil-moisture-npd-day' => 'de2de8373bb6887804bf880e8511d1feffb18e1be71e6593336fd4160159b962',
    'l:gibs-amsrue-soil-moisture-sca-day' => 'e05f2d30cab35caf551d586150d126b748c5d7213824306e9b26d566a5261573',
    'l:gibs-smap-l4-uncertainty-analyzed-root-zone-soil-moisture' => '22626078fe27331c352886110ed517c8e6e2da9f8f56fa796e6cd37ae271f45a',
    'l:gibs-smap-l4-uncertainty-analyzed-surface-soil-moisture' => '608cfdce77b8a8eb1c329d2871de8cc22e2844d91c27f125b533155a99c40e34',
    'l:gibs-smap-l4-soil-temperature-layer-1' => '9cb2f4b17649010b1b569ae349133db2f03ef4ce1d458aa5b06fc79ee14ed706',
    'l:gibs-smap-l2-passive-enhanced-day-soil-moisture-option1' => '9994f7f5a24b70811f48187c23a82e414bfcd71fe63930bb39120e6336b139f7',
    'l:gibs-smap-l2-passive-enhanced-day-soil-moisture-option2' => '2aaf4259c2376ed6f6aef8af09e2a7efaf7dc3ee4ab7d77679a128b9c712fb2a',
    'l:gibs-smap-l2-passive-day-soil-moisture-option3' => 'c0ec5892655ccc653248107d7d5fcf4ce62e74ae4c7bf105d47288145bd660d3',
    'l:gibs-smap-l2-passive-day-soil-moisture-option1' => '484eba23a5722a7207a2c2a03475376dacfe5dbc7e178f0e4dec0862a04f1d52',
    'l:gibs-modis-terra-l3-sst-midir-4km-night-daily' => '53c7d766578e681af22a175aee34173b727bcd7c8e4a62facdbda5ed585b2294',
    'l:gibs-amsrue-soil-moisture-sca-night' => 'dd04e741eb4bff9d828f9fcaa239a31478de4a45cb5b45f3fa9b69eddbb35ebf',
    'l:gibs-smap-l2-passive-enhanced-night-soil-moisture-option1' => '3d48b987cab7a5721355cc479f6e6c89682ad0b268eac58bf1d32d9d6668b2ce',
    'l:gibs-mls-co-215hpa-night' => '98f6d9c7b55e5718baf4148ae07782724535853765d2c1d74c6d512228464073',
    'l:gibs-mopitt-co-daily-surface-mixing-ratio-night' => '51412e25f380096e3f39b60bfe42d5fff01f319ef6b9f64e4025a621a77faf8e',
    'l:gibs-mopitt-co-daily-total-column-night' => '28a3d4b3f14ad3d43d6cc1a024115e7d2af911f8329b7fa7b297d7956d1a5c5e',
    'l:gibs-mopitt-co-daily-total-column-l2' => 'df534cf4e1b1b5ed2751a7cf823f9db9556a61b3f78a043b58e775ae173a82d9',
    'l:gibs-modis-terra-l3-sst-midir-9km-night-daily' => 'f818e51f66e0bf61d83d99f85a987c841dd7b3cce0c72a3a38e77ce16a903e67',
    'l:gibs-modis-terra-l3-sst-thermal-4km-night-daily' => '389d159390751105afa934aaafab1cd12b4a6c21e0b3e2a8b1c2c72deb4950cf',
    'l:gibs-modis-terra-l3-sst-thermal-9km-night-daily' => 'cddeab55bd6f63f38bee7af43ae9d00cfd6e5495ea22eb6f2233191c3d732b14',
    'l:gibs-smap-l2-passive-enhanced-night-soil-moisture-option2' => '5290b06e93b563d4f48c737860c9a99f3a0f9d33f0df53b5ae09f56ac05692b6',
    'l:gibs-smap-l3-passive-enhanced-night-soil-moisture' => 'b8f196a118d3442a02788312e74157d41fc5c030705f73211ffcb991d892113e',
    'l:gibs-smap-l2-passive-night-soil-moisture-option3' => '22f27ca22daff5270a5bfd2ea551a78aca950320a1ab494bb239a76f8ff8b8f6',
    'l:gibs-smap-l2-passive-night-soil-moisture-option1' => '332e9d0d5bb9d579513ab6577c20fca98a7ae9e3b276cce641d53338b10b0bee',
    'l:gibs-smap-l2-passive-night-soil-moisture-option2' => '6012a38378137f383227c6620f03c06f3d4152d192d5ce03ee4f4761dfd7f5ad',
    'l:gibs-smap-l3-passive-night-soil-moisture' => '43b35cf0d741b6222edfa8c6349c00eb429072786605711b037942021a0e2e80',
    'l:gibs-smap-l2-passive-day-soil-moisture-option2' => 'de21a5872209312983b05f8a8a1597ee8a07920080c0071c1bd289889809789c',
  ];

  /**
   * Hashes of later shipped pictures that are also being replaced.
   *
   * Environments may hold either the first picture or this later one.
   */
  public const REPLACED_INTERMEDIATE = [
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-h-rfi' => '91928e2ca6daa143ac6a077d74fceaab02750233b95565006dccdc2898ed50ab',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-v-rfi' => '2e37ee76156c251e68661f0c637731d603d7ade4bd534295006ed4b39ded13d9',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-h-rfi' => 'e3a20e65a01437db908c61b32a1fd0b6b154180644d01bf4b3d0c2a7ffdb55a9',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-v-rfi' => '76c8196870cc33615281df75d6324d864037a4bfb0afe0c07ebeddfae7e04248',
    'l:gibs-smap-l3-passive-day-soil-moisture' => '5d6ccf5dd4fdc4bf0b3b45cbdfa4c6415fc54540830cf1bd090351f906d9bdb9',
    'l:gibs-smap-l3-passive-enhanced-day-soil-moisture' => 'ef101068b7bc259768c6c63f9dacee832945c98d1a1030aaf611814012b645c7',
    'l:gibs-airs-precipitation-day' => 'de67a81614e8a55d0961f320292f5c13eb9aee974e0b8ab01f3fdff9538c6294',
    'l:nc-goes-water-vapor-imagery' => '33df21d4d1120348c1ab9e96f114d7e1af591a7b4f8f87794b6adb4a4e27f3ce',
    'l:gibs-airs-l2-relativehumidity-500hpa-day' => '79d7d0f50c2d5eb13c12b9b6d3754e779030b9e6b201c12c862b5962198b405c',
    'l:gibs-airs-l2-relativehumidity-500hpa-night' => 'fe1f979b2a5a16768f92f708fed145f32285a4a5d8697a3d8d4e158c01bb2649',
  ];

  /**
   * Module-relative seed file for a seeded Website View picture URI, or NULL.
   */
  public static function seedPath(string $uri): ?string {
    if (!preg_match('#^public://gs/website-view/(overview|category-[a-z0-9_-]+|layer-[a-z0-9_-]+)\.webp$#D', $uri, $m)) {
      return NULL;
    }
    $name = $m[1];
    if ($name === 'overview') {
      return 'seed/globalstatus/img/overview.webp';
    }
    return str_starts_with($name, 'category-')
      ? 'seed/globalstatus/img/' . substr($name, 9) . '.webp'
      : 'seed/globalstatus/img/layers/' . substr($name, 6) . '.webp';
  }

  /**
   * Whether the committed seed file should be served instead of the copy.
   */
  public static function useSeed(string $seed, string|false $copy): bool {
    if (!is_file($seed)) {
      return FALSE;
    }
    if (!is_string($copy) || !is_file($copy)) {
      return TRUE;
    }
    return filesize($copy) === filesize($seed) && hash_file('sha256', $copy) === hash_file('sha256', $seed);
  }

  /**
   * The URL to serve for a stored file.
   *
   * @param string $uri
   *   The stored file URI.
   * @param string|null $seedRel
   *   The module-relative seed file, or NULL.
   * @param string $url
   *   The stored file URL.
   * @param string $module
   *   The module path below the web root.
   */
  public static function url(string $uri, ?string $seedRel, string $url, string $module): string {
    if ($seedRel === NULL || $url === '') {
      return $url;
    }
    $module = trim($module, '/');
    $copy = \Drupal::service('file_system')->realpath($uri);
    return self::useSeed(DRUPAL_ROOT . '/' . $module . '/' . $seedRel, $copy) ? base_path() . $module . '/' . $seedRel : $url;
  }

  /**
   * Decides what a refresh does with one stored copy.
   *
   * @return string
   *   'update', 'current', or the reason it is skipped.
   */
  public static function decide(?string $stored, string $old, string $new): string {
    if ($stored === NULL) {
      return 'the stored image file is missing';
    }
    if ($stored === $new) {
      return 'current';
    }
    return $stored === $old ? 'update' : 'the stored image was edited';
  }

  /**
   * Refreshes stored copies of replaced seed pictures. Safe to re-run.
   *
   * A copy is replaced only while the card still uses the seeded file and
   * that file is byte for byte the one first shipped. Anything an editor
   * changed or removed is left alone and logged.
   */
  public static function refresh(): string {
    if (!WebsiteViewSeeder::wanted() || !\Drupal::state()->get(WebsiteViewCatalog::STATE_SEEDED, FALSE)) {
      Cache::invalidateTags(ScriptureConnections::tags());
      return 'Website View pictures: nothing to refresh on this site.';
    }
    $etm = \Drupal::entityTypeManager();
    $fs = \Drupal::service('file_system');
    $log = \Drupal::logger('gs_web_app');
    $base = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/';
    $n = ['updated' => 0, 'current' => 0, 'skipped' => 0];
    $skip = static function (string $key, string $why) use ($log, &$n): void {
      $n['skipped']++;
      $log->notice('Skipped refreshing the Website View picture for @key: @why.', ['@key' => $key, '@why' => $why]);
    };
    foreach (self::REPLACED as $key => $old) {
      [$kind, $id] = explode(':', $key, 2);
      $uri = self::DIR . ($kind === 'c' ? 'category-' : 'layer-') . $id . '.webp';
      $src = $base . self::seedPath($uri);
      if ($kind === 'c') {
        $found = $etm->getStorage('taxonomy_term')->loadByProperties([
          'vid' => WebsiteViewCatalog::VOCAB,
          'field_wv_key' => $id,
        ]);
      }
      else {
        $found = $etm->getStorage('node')->loadByProperties([
          'type' => WebsiteViewCatalog::BUNDLE,
          'field_wv_key' => $id,
        ]);
      }
      $entity = reset($found);
      if (!$entity) {
        $skip($key, 'the card was removed');
        continue;
      }
      $media = $entity->get('field_wv_picture')->entity;
      $file = $media && $media->hasField('field_media_gs_image') ? $media->get('field_media_gs_image')->entity : NULL;
      if (!$file || $file->getFileUri() !== $uri) {
        $skip($key, 'an editor changed or removed the picture');
        continue;
      }
      if (!is_file($src)) {
        $skip($key, 'the seed image is missing');
        continue;
      }
      $path = $fs->realpath($uri);
      $stored = is_string($path) && is_file($path) ? (string) hash_file('sha256', $path) : NULL;
      $action = self::decide($stored, $old, (string) hash_file('sha256', $src));
      if ($stored !== NULL && $stored === (self::REPLACED_INTERMEDIATE[$key] ?? NULL)) {
        $action = 'update';
      }
      if ($action === 'current') {
        $n['current']++;
        continue;
      }
      if ($action !== 'update') {
        $skip($key, $action);
        continue;
      }
      try {
        $fs->copy($src, $uri, FileExists::Replace);
      }
      catch (FileException $e) {
        $skip($key, 'the stored image could not be replaced');
        continue;
      }
      clearstatcache(TRUE, $path);
      $file->setSize(filesize($path));
      $file->save();
      if (function_exists('image_path_flush')) {
        image_path_flush($uri);
      }
      if ($size = getimagesize($path)) {
        $media->get('field_media_gs_image')->width = $size[0];
        $media->get('field_media_gs_image')->height = $size[1];
        $media->save();
      }
      $n['updated']++;
    }
    Cache::invalidateTags(array_merge([WebsiteViewCatalog::CACHE_TAG], ScriptureConnections::tags()));
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    return "Website View pictures: {$n['updated']} refreshed, {$n['current']} already current, {$n['skipped']} skipped.";
  }

}
