# Changelog

## [1.23.0](https://github.com/weiligao/uto-touren/compare/v1.22.2...v1.23.0) (2026-12-01)


### Features

* add public MCP endpoint for querying tour data ([#182](https://github.com/weiligao/uto-touren/issues/182)) ([fd4169a](https://github.com/weiligao/uto-touren/commit/fd4169a65d2c5a16e845cfb9dfc5cd590131b94e))


### Bug Fixes

* accessibility issues found by new Playwright browser tests ([#191](https://github.com/weiligao/uto-touren/issues/191)) ([42c1dfa](https://github.com/weiligao/uto-touren/commit/42c1dfab5d84390205261c79f55a9478ec1127cc))
* add DTSTAMP to calendar exports and escape carriage returns ([#193](https://github.com/weiligao/uto-touren/issues/193)) ([10ebed3](https://github.com/weiligao/uto-touren/commit/10ebed30f024ad15e7b67546745148c0bc5b3558))
* add the Integrative Tour type so its tours can be filtered ([#198](https://github.com/weiligao/uto-touren/issues/198)) ([b04ed35](https://github.com/weiligao/uto-touren/commit/b04ed355c04abd51331277879a9eaa8986596d62))
* allow at most one on-demand scrape per year every 10 minutes ([#187](https://github.com/weiligao/uto-touren/issues/187)) ([1062559](https://github.com/weiligao/uto-touren/commit/106255946030f2502ff392268fdc4445ad3332ea))
* calendar dialog keyboard focus, and split the largest components ([#200](https://github.com/weiligao/uto-touren/issues/200)) ([a280c2f](https://github.com/weiligao/uto-touren/commit/a280c2fe48d226a0e383e765718a92a34c11537c))
* decide whether a tour is past using today's date ([#195](https://github.com/weiligao/uto-touren/issues/195)) ([15e47c6](https://github.com/weiligao/uto-touren/commit/15e47c6bb55e097fc4a506527f515f1186e4bfba))
* do not cache failed tour-detail fetches for 7 days ([fd4169a](https://github.com/weiligao/uto-touren/commit/fd4169a65d2c5a16e845cfb9dfc5cd590131b94e))
* harden the nightly cron job's auth, logging and status codes ([#194](https://github.com/weiligao/uto-touren/issues/194)) ([b0d02d2](https://github.com/weiligao/uto-touren/commit/b0d02d258242a2ed79d8f36774c325274a6f675c))
* keep commas in shared filter links ([#186](https://github.com/weiligao/uto-touren/issues/186)) ([c6a9bad](https://github.com/weiligao/uto-touren/commit/c6a9badc9203a2d6cfb59f83d58fb54b98ba4e4f))
* pick up the nightly tour refresh within an hour ([fd4169a](https://github.com/weiligao/uto-touren/commit/fd4169a65d2c5a16e845cfb9dfc5cd590131b94e))
* protect /api/tour-detail with rate limiting and a known-tour check ([fd4169a](https://github.com/weiligao/uto-touren/commit/fd4169a65d2c5a16e845cfb9dfc5cd590131b94e))
* render home page per request instead of scraping SAC at build time ([#184](https://github.com/weiligao/uto-touren/issues/184)) ([e686f5d](https://github.com/weiligao/uto-touren/commit/e686f5de9e7ceda879bd2d48580f6cdc33e9e2cc))
* stop partial scrapes from overwriting cached tours ([#185](https://github.com/weiligao/uto-touren/issues/185)) ([12f01f9](https://github.com/weiligao/uto-touren/commit/12f01f9f84d4cb3fa196b348f85fed2c139d03ae))
* tab keyboard support, icon contrast and other accessibility details ([#196](https://github.com/weiligao/uto-touren/issues/196)) ([210af6e](https://github.com/weiligao/uto-touren/commit/210af6e74c1330d5e024c2dc7e6e24377be66231))


### Performance Improvements

* load only the tour years the home page needs ([#190](https://github.com/weiligao/uto-touren/issues/190)) ([8c3b53e](https://github.com/weiligao/uto-touren/commit/8c3b53e9ed88773d7b0e7fda606b308f1065f5d9))

## [1.22.2](https://github.com/weiligao/uto-touren/compare/v1.22.1...v1.22.2) (2026-11-22)


### Bug Fixes

* **deps:** upgrade FullCalendar to v7.1.5 ([#168](https://github.com/weiligao/uto-touren/issues/168)) ([443b58e](https://github.com/weiligao/uto-touren/commit/443b58e313ca95babcd0fdd90a4020650a5458b5))

## [1.22.1](https://github.com/weiligao/uto-touren/compare/v1.22.0...v1.22.1) (2026-06-19)


### Bug Fixes

* remove title column on mobile ([#128](https://github.com/weiligao/uto-touren/issues/128)) ([7c690c9](https://github.com/weiligao/uto-touren/commit/7c690c9cddf988234e6f297e2bc8e28b8866ee88))

## [1.22.0](https://github.com/weiligao/uto-touren/compare/v1.21.0...v1.22.0) (2026-06-19)


### Features

* improve table and calendar views ([#126](https://github.com/weiligao/uto-touren/issues/126)) ([27c9bff](https://github.com/weiligao/uto-touren/commit/27c9bffaced3a22a865f925edf92d676951dad01))

## [1.21.0](https://github.com/weiligao/uto-touren/compare/v1.20.0...v1.21.0) (2026-06-05)


### Features

* calendar improvements ([#116](https://github.com/weiligao/uto-touren/issues/116)) ([8feac96](https://github.com/weiligao/uto-touren/commit/8feac96be6014af83b8742bc394a87db03c2794c))

## [1.20.0](https://github.com/weiligao/uto-touren/compare/v1.19.0...v1.20.0) (2026-06-05)


### Features

* enhance caching strategy for historical tours with year-dependent TTL ([#114](https://github.com/weiligao/uto-touren/issues/114)) ([9314180](https://github.com/weiligao/uto-touren/commit/93141809957b91336b96526f7b1895b2d23eee82))

## [1.19.0](https://github.com/weiligao/uto-touren/compare/v1.18.0...v1.19.0) (2026-06-04)


### Features

* UX improvements and fixes ([#112](https://github.com/weiligao/uto-touren/issues/112)) ([f0f87ca](https://github.com/weiligao/uto-touren/commit/f0f87ca3211704e2ce205032b57663daac74ca4d))

## [1.18.0](https://github.com/weiligao/uto-touren/compare/v1.17.1...v1.18.0) (2026-06-03)


### Features

* SEO improvements ([#111](https://github.com/weiligao/uto-touren/issues/111)) ([0470e69](https://github.com/weiligao/uto-touren/commit/0470e6964ec1dfbcfda64d2bf4fa3706341e149e))


### Bug Fixes

* relax cache validation and remove cache fallback ([#108](https://github.com/weiligao/uto-touren/issues/108)) ([1734de6](https://github.com/weiligao/uto-touren/commit/1734de6a30983d3dc4cf3a4aee778aa3b39c5ada))

## [1.17.1](https://github.com/weiligao/uto-touren/compare/v1.17.0...v1.17.1) (2026-06-03)


### Bug Fixes

* add fallback to stale cache ([#106](https://github.com/weiligao/uto-touren/issues/106)) ([a79c658](https://github.com/weiligao/uto-touren/commit/a79c658986f025289d9252129b4777e74421d11a))

## [1.17.0](https://github.com/weiligao/uto-touren/compare/v1.16.0...v1.17.0) (2026-06-02)


### Features

* add backfill ([#104](https://github.com/weiligao/uto-touren/issues/104)) ([3c55a50](https://github.com/weiligao/uto-touren/commit/3c55a50a13f29765dac4ed4f2a534973dc3b1923))

## [1.16.0](https://github.com/weiligao/uto-touren/compare/v1.15.2...v1.16.0) (2026-05-13)


### Features

* performance improvements ([#87](https://github.com/weiligao/uto-touren/issues/87)) ([32b711e](https://github.com/weiligao/uto-touren/commit/32b711e064040bf70e5d7f419f37c7c04a4bdcaf))

## [1.15.2](https://github.com/weiligao/uto-touren/compare/v1.15.1...v1.15.2) (2026-05-04)


### Bug Fixes

* blur filter input after selection ([#78](https://github.com/weiligao/uto-touren/issues/78)) ([76f6b0d](https://github.com/weiligao/uto-touren/commit/76f6b0d199254c9075f0132f1b0f76ecbc3d68d5))

## [1.15.1](https://github.com/weiligao/uto-touren/compare/v1.15.0...v1.15.1) (2026-05-02)


### Bug Fixes

* add show past tours toggle ([#77](https://github.com/weiligao/uto-touren/issues/77)) ([2a5b1c4](https://github.com/weiligao/uto-touren/commit/2a5b1c40c8a23b3d0060b875c3b27a2e353f975f))
* change cron schedule ([#75](https://github.com/weiligao/uto-touren/issues/75)) ([0b40556](https://github.com/weiligao/uto-touren/commit/0b405566d453e5d51ea350de89001eddc637da55))

## [1.15.0](https://github.com/weiligao/uto-touren/compare/v1.14.0...v1.15.0) (2026-04-29)


### Features

* increase font size in tour leader and tour title filter inputs ([#73](https://github.com/weiligao/uto-touren/issues/73)) ([f6a78ff](https://github.com/weiligao/uto-touren/commit/f6a78ff227d81454e22ecda7b8fc720a24517673))

## [1.14.0](https://github.com/weiligao/uto-touren/compare/v1.13.0...v1.14.0) (2026-04-29)


### Features

* filter by leader name & tour title ([#71](https://github.com/weiligao/uto-touren/issues/71)) ([059bb10](https://github.com/weiligao/uto-touren/commit/059bb10f4958c66917254674103d0fd0c2ae3b97))

## [1.13.0](https://github.com/weiligao/uto-touren/compare/v1.12.0...v1.13.0) (2026-04-15)


### Features

* scrape tours via cron job ([#64](https://github.com/weiligao/uto-touren/issues/64)) ([ff912b7](https://github.com/weiligao/uto-touren/commit/ff912b7448d66a89da11382cb7b83a16de6a1020))

## [1.12.0](https://github.com/weiligao/uto-touren/compare/v1.11.0...v1.12.0) (2026-04-12)


### Features

* add filter states to url ([#59](https://github.com/weiligao/uto-touren/issues/59)) ([fb33d99](https://github.com/weiligao/uto-touren/commit/fb33d995b79ffbdc23e7581abfec4d0d84a41742))
* bump versions ([#61](https://github.com/weiligao/uto-touren/issues/61)) ([1787b60](https://github.com/weiligao/uto-touren/commit/1787b60a5545947118f0ac59271ca33c195c7b48))
* fix clear filters button's position ([#62](https://github.com/weiligao/uto-touren/issues/62)) ([b0356cc](https://github.com/weiligao/uto-touren/commit/b0356ccd242c4ea63bd8c97005669a2807eebbf0))

## [1.11.0](https://github.com/weiligao/uto-touren/compare/v1.10.0...v1.11.0) (2026-04-07)


### Features

* add additional icons ([#51](https://github.com/weiligao/uto-touren/issues/51)) ([827cf7c](https://github.com/weiligao/uto-touren/commit/827cf7c80292bca7a5bb014b881d3495b92395da))

## [1.10.0](https://github.com/weiligao/uto-touren/compare/v1.9.0...v1.10.0) (2026-04-06)


### Features

* bump versions ([#49](https://github.com/weiligao/uto-touren/issues/49)) ([c7cb053](https://github.com/weiligao/uto-touren/commit/c7cb053e5786173378da7cc8c38e11bc72e30acb))

## [1.9.0](https://github.com/weiligao/uto-touren/compare/v1.8.0...v1.9.0) (2026-04-02)


### Features

* add weekday filter ([#43](https://github.com/weiligao/uto-touren/issues/43)) ([7832fd5](https://github.com/weiligao/uto-touren/commit/7832fd5d7039558ebde6c6e049bb783493655c2f))

## [1.8.0](https://github.com/weiligao/uto-touren/compare/v1.7.0...v1.8.0) (2026-04-01)


### Features

* improve caching using Redis cache ([#41](https://github.com/weiligao/uto-touren/issues/41)) ([bb275c3](https://github.com/weiligao/uto-touren/commit/bb275c37bc77c721b94f3f2f7909b2bdb83a3a69))

## [1.7.0](https://github.com/weiligao/uto-touren/compare/v1.6.2...v1.7.0) (2026-03-31)


### Features

* add event type filter ([#38](https://github.com/weiligao/uto-touren/issues/38)) ([69a9920](https://github.com/weiligao/uto-touren/commit/69a9920d839591c7506738a50b9caf49c6390682))

## [1.6.2](https://github.com/weiligao/uto-touren/compare/v1.6.1...v1.6.2) (2026-03-31)


### Bug Fixes

* update workflows ([#34](https://github.com/weiligao/uto-touren/issues/34)) ([be3c52e](https://github.com/weiligao/uto-touren/commit/be3c52efeb574c70469668c185ed14392eb202f3))

## [1.6.1](https://github.com/weiligao/uto-touren/compare/v1.6.0...v1.6.1) (2026-03-31)


### Bug Fixes

* add cd workflow ([#32](https://github.com/weiligao/uto-touren/issues/32)) ([6f2ef33](https://github.com/weiligao/uto-touren/commit/6f2ef33a659db599f3fb632ae72440d359dd3a4f))

## [1.6.0](https://github.com/weiligao/uto-touren/compare/v1.5.1...v1.6.0) (2026-03-31)


### Features

* replace loading spinner with progress ring ([#28](https://github.com/weiligao/uto-touren/issues/28)) ([16fee31](https://github.com/weiligao/uto-touren/commit/16fee31760b9042fd326b67b7cf4b4b668c4f7b2))
* update og-image ([#30](https://github.com/weiligao/uto-touren/issues/30)) ([2dfc2dc](https://github.com/weiligao/uto-touren/commit/2dfc2dcab39a86b773f401b6ee3dd4d77d364d63))

## [1.5.1](https://github.com/weiligao/uto-touren/compare/v1.5.0...v1.5.1) (2026-03-30)


### Bug Fixes

* add padding to dropdown arrow ([#26](https://github.com/weiligao/uto-touren/issues/26)) ([28c45db](https://github.com/weiligao/uto-touren/commit/28c45db350dc04699bb53e18b08579422a420ce3))

## [1.5.0](https://github.com/weiligao/uto-touren/compare/v1.4.0...v1.5.0) (2026-03-30)


### Features

* add Google Calendar integration ([#25](https://github.com/weiligao/uto-touren/issues/25)) ([041fe21](https://github.com/weiligao/uto-touren/commit/041fe2128b4002aeb59fe56e5a071d99caf8f9b7))
* add tour details and registration reminder to .ics ([#24](https://github.com/weiligao/uto-touren/issues/24)) ([3b7fda6](https://github.com/weiligao/uto-touren/commit/3b7fda644a5237ea86b51fe08f8dc3eb3b73ca08))
* persist filters in URL ([#21](https://github.com/weiligao/uto-touren/issues/21)) ([cab7413](https://github.com/weiligao/uto-touren/commit/cab7413e8c2a0b85712ccbe077edc59283751b2f))
* persist filters in URL, add post-search multi-select chip filters ([#23](https://github.com/weiligao/uto-touren/issues/23)) ([9f30fec](https://github.com/weiligao/uto-touren/commit/9f30fecb1ae0de616b06c2cb8ccda3cfccafe1f8))

## [1.4.0](https://github.com/weiligao/uto-touren/compare/v1.3.0...v1.4.0) (2026-03-29)


### Features

* add vercel analytics ([#19](https://github.com/weiligao/uto-touren/issues/19)) ([ea89bec](https://github.com/weiligao/uto-touren/commit/ea89bec81bd76709c91b27667ec360554c21177f))

## [1.3.0](https://github.com/weiligao/uto-touren/compare/v1.2.0...v1.3.0) (2026-03-29)


### Features

* use square og-image ([#17](https://github.com/weiligao/uto-touren/issues/17)) ([5babc8a](https://github.com/weiligao/uto-touren/commit/5babc8acd3ad76ef93ab70587236a220f663656a))

## [1.2.0](https://github.com/weiligao/uto-touren/compare/v1.1.0...v1.2.0) (2026-03-29)


### Features

* update og-image ([e725bdf](https://github.com/weiligao/uto-touren/commit/e725bdfd163fdab8bed250a00a5c23be7521f987))

## [1.2.0](https://github.com/weiligao/uto-touren/compare/v1.1.0...v1.2.0) (2026-03-29)


### Features

* update og-image ([e725bdf](https://github.com/weiligao/uto-touren/commit/e725bdfd163fdab8bed250a00a5c23be7521f987))

## [1.1.0](https://github.com/weiligao/uto-touren/compare/v1.0.1...v1.1.0) (2026-03-29)


### Features

* update og-image ([#12](https://github.com/weiligao/uto-touren/issues/12)) ([e1eca87](https://github.com/weiligao/uto-touren/commit/e1eca8770b7b67b5ad93d6fdc943104d7165016a))

## [1.0.1](https://github.com/weiligao/uto-touren/compare/v1.0.0...v1.0.1) (2026-03-29)


### Bug Fixes

* version number ([014b6c6](https://github.com/weiligao/uto-touren/commit/014b6c6269dc4ddb94b153c9981ad60042a7e756))

## 1.0.0 (2026-03-29)


### Features

* add calendar view and group dropdown ([#1](https://github.com/weiligao/uto-touren/issues/1)) ([c1eae3b](https://github.com/weiligao/uto-touren/commit/c1eae3ba8504a71497245874b70b0bd8b0ccce7a))
* add footer and accessibility improvements ([29cb1df](https://github.com/weiligao/uto-touren/commit/29cb1dfda54c12d9dc38a3b7a8a3dae96177ccd5))
* add ics download ([#6](https://github.com/weiligao/uto-touren/issues/6)) ([a28dd48](https://github.com/weiligao/uto-touren/commit/a28dd487dbfcb530b0d907cc6bc58285921870e3))
* add mobile design & improved UX  ([#7](https://github.com/weiligao/uto-touren/issues/7)) ([03ee978](https://github.com/weiligao/uto-touren/commit/03ee978381453630537b94cc2b6e87f6193ec1a4))
* initial commit ([3e3f8f7](https://github.com/weiligao/uto-touren/commit/3e3f8f7f1b54580003cfc7a749ae9cdf561113cf))
