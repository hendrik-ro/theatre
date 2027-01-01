## [2.1.1](https://github.com/hendrik-ro/theatre/compare/v2.1.0...v2.1.1) (2027-01-01)


### Bug Fixes

* **server:** atomical refresh token rotation ([c8fd2d6](https://github.com/hendrik-ro/theatre/commit/c8fd2d617507a6d80d132c99855f95db7389ba9d))
* **server:** average rating queries allow for null ([8709486](https://github.com/hendrik-ro/theatre/commit/87094869d06b1bef9662b6997e3c634fd3341896))

# [2.1.0](https://github.com/hendrik-ro/theatre/compare/v2.0.0...v2.1.0) (2026-12-31)


### Bug Fixes

* **client:** align css, sorting ui ([1e32061](https://github.com/hendrik-ro/theatre/commit/1e320613de00c5550ded13c885df9e4a1e9fa67d))
* **client:** movies page spacing ([7a54332](https://github.com/hendrik-ro/theatre/commit/7a543329a102d66acbd9cc801b90642f6d8102c5))
* **client:** table fixed size ([4753869](https://github.com/hendrik-ro/theatre/commit/4753869e42d233be568c8c5bac89deb00af12e74))


### Features

* **client:** genre short cuts on landing page ([5b4547e](https://github.com/hendrik-ro/theatre/commit/5b4547e7d1d137fa7f60aa2b485a001e4f15ff1f))
* **client:** landing page rework, collapsed statistics ([608c0e3](https://github.com/hendrik-ro/theatre/commit/608c0e3bfa2c541457bd5e0617ebb2597f1a13e5))
* **client:** movie table actions ([729d08e](https://github.com/hendrik-ro/theatre/commit/729d08e5fc905dc5bcfd77c00b42fe2d22e2c5d2))
* **client:** reworked detail page ([75fef15](https://github.com/hendrik-ro/theatre/commit/75fef1511dd492cc64e56d5fa8ea2f4fccba8720))

# [2.0.0](https://github.com/hendrik-ro/theatre/compare/v1.9.0...v2.0.0) (2026-12-27)


### Code Refactoring

* complete the monorepo rebuild - full client SPA and test suite ([d12bba2](https://github.com/hendrik-ro/theatre/commit/d12bba2e0101368aa30ac9af30d2108dd1379112))


### BREAKING CHANGES

* previous implementation replaced by the layered monorepo architecture

# [1.9.0](https://github.com/hendrik-ro/theatre/compare/v1.8.0...v1.9.0) (2026-12-27)


### Bug Fixes

* **client:** build shared before vite build in prebuild ([7ad6f08](https://github.com/hendrik-ro/theatre/commit/7ad6f084fceca862e0efad5f731c01059dff6b4c))


### Features

* **client:** add/edit movies ([2145e4e](https://github.com/hendrik-ro/theatre/commit/2145e4e7499219e2d8e65d4d62dd54ed5b3d6151))
* **client:** authentication ([1aa4603](https://github.com/hendrik-ro/theatre/commit/1aa4603318a6d2259cbde516e212de45906d09dd))
* **client:** movies list ([dc9157e](https://github.com/hendrik-ro/theatre/commit/dc9157efa561d931fd3ead82b5735a4ab08ff0e6))
* **client:** rating UI ([eed8f75](https://github.com/hendrik-ro/theatre/commit/eed8f75a63d74f161b24c29a57170dadafcaafea))
* **client:** statistics ([4c801f1](https://github.com/hendrik-ro/theatre/commit/4c801f184db13d7b07017432784bcdae23d1c356))
* **client:** watchlists ([57b7568](https://github.com/hendrik-ro/theatre/commit/57b7568dac520a777d167ac0ecf2ef233c6bef15))

# [1.8.0](https://github.com/hendrik-ro/theatre/compare/v1.7.0...v1.8.0) (2026-12-26)


### Bug Fixes

* **server:** inWatchlist defaults to false ([74bd738](https://github.com/hendrik-ro/theatre/commit/74bd738b5ce00fbc58920546119e5870e4c32071))


### Features

* **server:** inWatchlist boolean ([b9d6197](https://github.com/hendrik-ro/theatre/commit/b9d61971da98f263a42a47697f40b6d6380f344f))

# [1.7.0](https://github.com/hendrik-ro/theatre/compare/v1.6.0...v1.7.0) (2026-12-02)


### Bug Fixes

* **server:** deterministic result for getMovieRatingsTEST ([aa7ca2b](https://github.com/hendrik-ro/theatre/commit/aa7ca2b54679781a811ff1a49ca832d4127e3443))
* **server:** logs by req.originalUrl ([47f047e](https://github.com/hendrik-ro/theatre/commit/47f047e649123f6e84123fa5d09d56111ab360d2))


### Features

* **server:** endpoint GET /meta for aggregated metadata ([d6f4db5](https://github.com/hendrik-ro/theatre/commit/d6f4db599b316ec07b10f301dbfc6a794c0741ae))
* **server:** meta data query ([8adcd98](https://github.com/hendrik-ro/theatre/commit/8adcd98fb35b1f4998d93c477d60602ca9b47ee6))

# [1.6.0](https://github.com/hendrik-ro/theatre/compare/v1.5.0...v1.6.0) (2026-11-30)


### Features

* **server:** admin tools promote, demote, revoke refresh tokens ([50bd1af](https://github.com/hendrik-ro/theatre/commit/50bd1af2de5f511bc1d2317bd13acc98e4fb2fe4))

# [1.5.0](https://github.com/hendrik-ro/theatre/compare/v1.4.0...v1.5.0) (2026-11-28)


### Bug Fixes

* **server:** userUpdate on password revokes session + email to lower case ([fe00398](https://github.com/hendrik-ro/theatre/commit/fe003986402b31d4fd8775c05914a1691094142a))


### Features

* **server:** password change requires current pw ([f34c155](https://github.com/hendrik-ro/theatre/commit/f34c155aacc1dda168b36230a74194911ca8a699))
* **server:** session mgmt one token per device ([1743ae1](https://github.com/hendrik-ro/theatre/commit/1743ae1b7c1a3f9981396ff93a5c8ec78d1b4c0f))
* **server:** user role super user ([c4dcf4a](https://github.com/hendrik-ro/theatre/commit/c4dcf4a3a978bb8faad7013287f54feeb2502f36))
* **server:** users self update, db query, controller, route ([6305b1c](https://github.com/hendrik-ro/theatre/commit/6305b1ccede8af617474ab9412ce9e9dee744dd3))

# [1.4.0](https://github.com/hendrik-ro/theatre/compare/v1.3.0...v1.4.0) (2026-11-25)


### Bug Fixes

* **server:** dummy hashPassword call in usersLogin ([3941751](https://github.com/hendrik-ro/theatre/commit/394175177a2db69940c8be9badeeca107b9b37b4))
* **server:** map FK violations to 404 ([0cdeb37](https://github.com/hendrik-ro/theatre/commit/0cdeb3762677c29ae8d45534d1a4b68a22ab7e5b))
* **server:** nulls last on descending sorts of nullable columns ([c0f2fc3](https://github.com/hendrik-ro/theatre/commit/c0f2fc307fbcc2a41a3d6545505229628926dad4))


### Features

* **server:** watchlists controllers + routes ([1b7000c](https://github.com/hendrik-ro/theatre/commit/1b7000ca7b0a50ed5cb565ea0025de6492acb978))
* **server:** watchlists table + queries ([616b883](https://github.com/hendrik-ro/theatre/commit/616b883b2598762c2f73413afab6bba9868020f4))

# [1.3.0](https://github.com/hendrik-ro/theatre/compare/v1.2.0...v1.3.0) (2026-11-25)


### Bug Fixes

* **server:** rate missing movie returns 404 ([e732309](https://github.com/hendrik-ro/theatre/commit/e732309ac85263f0ddec23557d01184fc3d6c75b))


### Features

* **server:** end-to-end tests via supertest ([5a01b15](https://github.com/hendrik-ro/theatre/commit/5a01b1573a616797f34bd0e52ad343e99dc65dc5))

# [1.2.0](https://github.com/hendrik-ro/theatre/compare/v1.1.0...v1.2.0) (2026-11-24)

### Bug Fixes

- **server:** max search query filter, eq genre search, default orderBy asc ([23a17b8](https://github.com/hendrik-ro/theatre/commit/23a17b86773c2fd3bbb20d9816eb63d09d722799))
- **server:** movies route query parsing, 404/hang guards, 409 split ([54d7382](https://github.com/hendrik-ro/theatre/commit/54d7382e279d8f51a1f4160828cbe47034958acc))

### Features

- **server:** endpoint movies ([35a394a](https://github.com/hendrik-ro/theatre/commit/35a394a924c12d5d2a63306982546a0593aeef82))
- **server:** harden movie queries, helpers, filters ([5bc2228](https://github.com/hendrik-ro/theatre/commit/5bc2228a5b6f2641c2e96ad1a1b31e02ab4a58f6))
- **server:** movieRatings sub-router ([430f84e](https://github.com/hendrik-ro/theatre/commit/430f84e522bd6835f5c7025429638f228da1015f))
- **server:** movieRatings table, queries, tests ([0cf994a](https://github.com/hendrik-ro/theatre/commit/0cf994ab647f31609f24d45239e5b9463d5c63ab))
- **server:** movies query getAllMovies ([95988d5](https://github.com/hendrik-ro/theatre/commit/95988d5e9af5559cc020d1a3468938a0011dd9bf))
- **server:** movies table ([e767cb7](https://github.com/hendrik-ro/theatre/commit/e767cb7b8485b0fe8b4ce3d9838cfcfbeacbd7ab))
- **server:** pagination, filtering, sorting ([b13f84b](https://github.com/hendrik-ro/theatre/commit/b13f84b3a1e93fb4a3e72625271001536b200a37))
- **shared:** updated models genres, movies, users ([139ee7f](https://github.com/hendrik-ro/theatre/commit/139ee7f19d773a3f88757f3505e9310f1529dee2))

# [1.1.0](https://github.com/hendrik-ro/theatre/compare/v1.0.0...v1.1.0) (2026-11-17)

### Bug Fixes

- closeDB at server shutdown, jwt rethrow err ([e4d98ae](https://github.com/hendrik-ro/theatre/commit/e4d98ae6efa0f499313adddd555eab4944583e74))

### Features

- **server:** unit tests ([911f885](https://github.com/hendrik-ro/theatre/commit/911f8853d88704cb47e2df9136f72ca7cb1318f2))

# 1.0.0 (2026-11-17)

### Bug Fixes

- **server:** predev script ([938447c](https://github.com/hendrik-ro/theatre/commit/938447c778ebf9ac1faea8430f995cdcbbb00c26))

### Features

- **server:** user routes, jwt auth middleware, refresh token validation ([afe8215](https://github.com/hendrik-ro/theatre/commit/afe82154664060b50a1ba8e0f4cc527d8b46d20e))
- **server:** users table, queries, first migration ([9c805d0](https://github.com/hendrik-ro/theatre/commit/9c805d0f162e185ec4a010b9e738fb1f2dadf766))
