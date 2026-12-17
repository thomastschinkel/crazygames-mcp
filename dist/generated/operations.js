export const OPERATIONS = {
    "myProfile": {
        "kind": "query",
        "name": "GetMyProfile",
        "document": "query GetMyProfile {\n  me {\n    id\n    name\n    email\n    gameFeedbackEmail {\n      email\n      isVerified\n    }\n    iapSupportEmail {\n      email\n      isVerified\n    }\n    publicProfile {\n      displayName\n      tiktok\n      discordInvite\n      facebook\n      instagram\n      twitter\n      youtube\n    }\n    locale\n    hasAcceptedLegal\n    hasOptedOutUserFeedbackEmail\n    dailyRecapsEnabled\n    weeklyRecapsEnabled\n    monthlyRecapsEnabled\n    hasOptedOutProductUpdateEmails\n    roles\n    startsInFullLaunch\n  }\n}",
        "inputs": {}
    },
    "profileUpdate": {
        "kind": "mutation",
        "name": "DeveloperProfileGranularUpdate",
        "document": "mutation DeveloperProfileGranularUpdate($input: DeveloperProfileGranularUpdateInput!) {\n  developerProfileGranularUpdate(input: $input) {\n    id\n    name\n    email\n    hasAcceptedLegal\n    hasOptedOutProductUpdateEmails\n  }\n}",
        "inputs": {
            "DeveloperProfileGranularUpdateInput": "{ name: String, acceptTermsVersion: String, hasOptedOutProductUpdateEmails: Boolean, referrer: String, otherReferrer: String }"
        }
    },
    "publicProfileUpdate": {
        "kind": "mutation",
        "name": "savePublicProfile",
        "document": "mutation savePublicProfile($input: DeveloperPublicProfileUpdateInput!) {\n  developerPublicProfileUpdate(input: $input) {\n    success\n  }\n}",
        "inputs": {
            "DeveloperPublicProfileUpdateInput": "{ displayName: String, tiktok: String, discordInvite: String, instagram: String, facebook: String, twitter: String, youtube: String }"
        }
    },
    "emailPreferencesUpdate": {
        "kind": "mutation",
        "name": "updateEmailPreferences",
        "document": "mutation updateEmailPreferences($input: UpdateEmailPreferencesInput!) {\n  developerUpdateEmailPreferences(input: $input) {\n    gameFeedbackEmail {\n      email\n      isVerified\n    }\n    iapSupportEmail {\n      email\n      isVerified\n    }\n  }\n}",
        "inputs": {
            "UpdateEmailPreferencesInput": "{ gameFeedbackEmail: String!, iapSupportEmail: String!, hasOptedOutUserFeedbackEmail: Boolean!, hasOptedOutProductUpdateEmails: Boolean!, dailyRecapsEnabled: Boolean!, weeklyRecapsEnabled: Boolean!, monthlyRecapsEnabled: Boolean! }"
        }
    },
    "verifyEmail": {
        "kind": "mutation",
        "name": "DeveloperVerifyEmail",
        "document": "mutation DeveloperVerifyEmail($input: DeveloperVerifyEmailInput!) {\n  developerVerifyEmail(input: $input)\n}",
        "inputs": {
            "DeveloperVerifyEmailInput": "{ id: String!, code: String!, emailType: DeveloperVerifyEmailType! }",
            "DeveloperVerifyEmailType": "gameFeedbackEmail | iapSupportEmail"
        }
    },
    "developerCreate": {
        "kind": "mutation",
        "name": "DeveloperCreate",
        "document": "mutation DeveloperCreate {\n  developerCreate {\n    id\n    name\n    email\n    hasAcceptedLegal\n    hasOptedOutUserFeedbackEmail\n  }\n}",
        "inputs": {}
    },
    "notice": {
        "kind": "query",
        "name": "GetNotice",
        "document": "query GetNotice {\n  notice {\n    id\n    notice\n  }\n}",
        "inputs": {}
    },
    "mySubmissions": {
        "kind": "query",
        "name": "GetMySubmissions",
        "document": "query GetMySubmissions {\n  me {\n    id\n    ...DeveloperSubmissionListItemFragment\n  }\n}\n\nfragment DeveloperSubmissionListItemFragment on Developer {\n  submissions {\n    id\n    gameName\n    gameStatus\n    isFullLaunch\n    createdAt\n    status\n    businessStatus\n    isPending\n    slug\n    hasPendingArtUpdate\n    hasActiveFeedback\n    latestNonDraftBuild {\n      ...GameBuildFragment\n    }\n    landscapeCover {\n      path\n      temporaryUrl(preferPath: true)\n    }\n  }\n}\n\nfragment GameBuildFragment on GameBuild {\n  id\n  gameId\n  createdAt\n  status\n  loaderType\n  loaderConfigJson\n  gameframeConfigJson\n  files {\n    ...GameFileFragment\n  }\n  apsConfig {\n    progressType\n  }\n  unityConfig {\n    saveFileNames\n  }\n  totalFileSize\n  s3Location\n  fullscreen\n  iosFriendly\n  iosAppFriendly\n  androidFriendly\n  androidAppFriendly\n  isEligibleForMobileHomepage\n  chromebookFriendly\n  safariFriendly\n  hasIap\n  hasLeaderboard\n  mobileOrientation\n  allowEmbed\n  sandbox\n  platformAudioMuteSupported\n  qaResult {\n    ...QAResultFragment\n  }\n  adminQaResult {\n    ...QAResultFragment\n  }\n  updateNotes\n  statusChanges {\n    status\n    changedOn\n    authorName\n    isFullLaunch\n  }\n  feedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n}\n\nfragment GameFileFragment on GameFile {\n  uploadFileId\n  fileName\n  publicUrl\n  size\n}\n\nfragment QAResultFragment on QAResult {\n  detectedSDKFunctionality\n  basicRequirements {\n    ...QABasicRequirementsFragment\n  }\n  fullRequirements {\n    ...QAFullRequirementsFragment\n  }\n  SDKImplemented\n  adScenario\n  SDKInfo {\n    sdkType\n    version\n    wrapper {\n      engine\n      sdkVersion\n    }\n  }\n  initialLoadSizeBytes\n  maxUsedMemoryBytes\n  sdkLoadedFromUs\n  SDKFeatures\n  failedSDKFeatures\n  unfulfilledMainRequirements\n}\n\nfragment QABasicRequirementsFragment on BasicRequirements {\n  initialDownloadSize\n  initialLoadTime\n  firstGameplayStart\n  gameplayChecks\n  noExternalAds\n  noExternalLogin\n  chromeEdgeFriendly\n  mobileFriendly\n  gameplayStart\n  runsOnCrazyGamesDomains\n  inviteLinkFunctionalityUsed\n  inviteButtonFunctionalityUsed\n  inviteButtonUsedCorrectly\n  isInstantMultiplayerSupported\n  hasChat\n  friendInvitationFlows\n  retainsFriendsInLobby\n  supportsDisableChat\n  mentionsTermsAndPrivacy\n  joinRoomListenerUsed\n  usesUpdateMultiplerRoomData\n}\n\nfragment QAFullRequirementsFragment on FullRequirements {\n  startsAndStopsGameplay\n  landsUserInGameplay\n  adheresToAdsRequirements\n  progressLinkedToCzyAccount\n  useCzyUsernameAndAvatar\n  automaticLogicCzyUsers\n  getXsollaUserToken\n  IAPWorksCorrectly\n  chromebookFriendly\n  adsPlacedCorrectly\n  midgameAd\n  rewardedAd\n  banner\n  adBlockSupported\n  savesAndLoadsProgress\n  usesUnityCustomBuild\n  submitScore\n  audioChanged\n}",
        "inputs": {}
    },
    "mySubmission": {
        "kind": "query",
        "name": "GetMySubmission",
        "document": "query GetMySubmission($id: String!) {\n  me {\n    id\n    submission(id: $id) {\n      ...FullSubmissionFragment\n    }\n  }\n}\n\nfragment FullSubmissionFragment on Submission {\n  id\n  slug\n  gameName\n  gameStatus\n  categoryId\n  categoryName\n  tagIds\n  description\n  controls\n  marketingCreativesUrl\n  steamStoreLink\n  appStoreLink\n  playStoreLink\n  playStoreDownloads\n  appStoreDownloads\n  steamDownloads\n  status\n  businessStatus\n  hadBasicLaunch\n  isOnBasicLaunch\n  hasMetrics\n  canRunArtworkExperiments\n  businessAssignee {\n    email\n  }\n  createdAt\n  submittedOn\n  slug\n  mobileFriendly\n  hasActiveArtworkExperiment\n  hasPendingBuildUpdate\n  hasPendingArtUpdate\n  artworkVersions {\n    ...GameArtworkFragment\n  }\n  landscapeCover {\n    path\n    temporaryUrl(preferPath: true)\n  }\n  filesChanged\n  iframeLinkChanged\n  developer {\n    id\n    hasReleaseRights\n  }\n  multiplayerOptions {\n    isMultiplayer\n    supportsInstantJoin\n    hasModeratedChat\n    supportsPrivateLobby\n    instantJoinLaunchesInPrivateLobby\n    minLobbySize\n    maxLobbySize\n  }\n  gameBuilds {\n    ...GameBuildFragment\n  }\n  rawRevenueShareOptions\n  revenueShareVersion\n  isInvited\n  isFullLaunch\n  basicLaunchOn\n  basicLaunchExtendedOn\n  basicLaunchRestartedByDeveloperOn\n  basicLaunchExpiresOn\n  basicLaunchEffectiveEndsOn\n  legalFormStatus\n  statusChanges {\n    status\n    changedOn\n    isFullLaunch\n  }\n  game {\n    id\n    addedOn\n    allowIap\n    allowLeaderboard\n    hasLeaderboard\n    rawLeaderboardOptions\n    leaderboardFlaggingDisabled\n    leaderboardAutoDeleteFlaggedScores\n    leaderboardGuide {\n      ...TranslatedEntryFragment\n    }\n  }\n  acceptedTermsVersion\n  gameJamId\n  skipFileChecks\n  generalFeedback {\n    id\n    authorId\n    authorName\n    text\n    isFixed\n    deadline\n    createdAt\n  }\n  currentArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  allArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  currentBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  allBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  rejectionFeedback\n  toolsUsed\n  toolsUsedOther\n  isFastLane\n}\n\nfragment GameArtworkFragment on GameArtwork {\n  id\n  status\n  isVariant\n  createdAt\n  updatedAt\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  covers {\n    cover16x9 {\n      ...ArtworkCoverFragment\n    }\n    cover2x3 {\n      ...ArtworkCoverFragment\n    }\n    cover1x1 {\n      ...ArtworkCoverFragment\n    }\n  }\n  videos {\n    landscape {\n      ...ArtworkVideoFragment\n    }\n    portrait {\n      ...ArtworkVideoFragment\n    }\n  }\n  artFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n    authorName\n  }\n}\n\nfragment ArtworkCoverFragment on ArtworkCover {\n  path\n  uploadId\n  tempPath\n  temporaryUrl\n  size\n}\n\nfragment ArtworkVideoFragment on ArtworkVideo {\n  original\n  thumbnail\n  sizes\n  blurredVideos\n}\n\nfragment GameBuildFragment on GameBuild {\n  id\n  gameId\n  createdAt\n  status\n  loaderType\n  loaderConfigJson\n  gameframeConfigJson\n  files {\n    ...GameFileFragment\n  }\n  apsConfig {\n    progressType\n  }\n  unityConfig {\n    saveFileNames\n  }\n  totalFileSize\n  s3Location\n  fullscreen\n  iosFriendly\n  iosAppFriendly\n  androidFriendly\n  androidAppFriendly\n  isEligibleForMobileHomepage\n  chromebookFriendly\n  safariFriendly\n  hasIap\n  hasLeaderboard\n  mobileOrientation\n  allowEmbed\n  sandbox\n  platformAudioMuteSupported\n  qaResult {\n    ...QAResultFragment\n  }\n  adminQaResult {\n    ...QAResultFragment\n  }\n  updateNotes\n  statusChanges {\n    status\n    changedOn\n    authorName\n    isFullLaunch\n  }\n  feedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n}\n\nfragment GameFileFragment on GameFile {\n  uploadFileId\n  fileName\n  publicUrl\n  size\n}\n\nfragment QAResultFragment on QAResult {\n  detectedSDKFunctionality\n  basicRequirements {\n    ...QABasicRequirementsFragment\n  }\n  fullRequirements {\n    ...QAFullRequirementsFragment\n  }\n  SDKImplemented\n  adScenario\n  SDKInfo {\n    sdkType\n    version\n    wrapper {\n      engine\n      sdkVersion\n    }\n  }\n  initialLoadSizeBytes\n  maxUsedMemoryBytes\n  sdkLoadedFromUs\n  SDKFeatures\n  failedSDKFeatures\n  unfulfilledMainRequirements\n}\n\nfragment QABasicRequirementsFragment on BasicRequirements {\n  initialDownloadSize\n  initialLoadTime\n  firstGameplayStart\n  gameplayChecks\n  noExternalAds\n  noExternalLogin\n  chromeEdgeFriendly\n  mobileFriendly\n  gameplayStart\n  runsOnCrazyGamesDomains\n  inviteLinkFunctionalityUsed\n  inviteButtonFunctionalityUsed\n  inviteButtonUsedCorrectly\n  isInstantMultiplayerSupported\n  hasChat\n  friendInvitationFlows\n  retainsFriendsInLobby\n  supportsDisableChat\n  mentionsTermsAndPrivacy\n  joinRoomListenerUsed\n  usesUpdateMultiplerRoomData\n}\n\nfragment QAFullRequirementsFragment on FullRequirements {\n  startsAndStopsGameplay\n  landsUserInGameplay\n  adheresToAdsRequirements\n  progressLinkedToCzyAccount\n  useCzyUsernameAndAvatar\n  automaticLogicCzyUsers\n  getXsollaUserToken\n  IAPWorksCorrectly\n  chromebookFriendly\n  adsPlacedCorrectly\n  midgameAd\n  rewardedAd\n  banner\n  adBlockSupported\n  savesAndLoadsProgress\n  usesUnityCustomBuild\n  submitScore\n  audioChanged\n}\n\nfragment TranslatedEntryFragment on TranslatedEntry {\n  locale\n  text\n}",
        "inputs": {}
    },
    "mySubmissionEligibility": {
        "kind": "query",
        "name": "GetMySubmissionEligibility",
        "document": "query GetMySubmissionEligibility {\n  me {\n    id\n    submissionEligibility {\n      canSubmit\n      blockedReason\n      blockedMessage\n      blockedUntil\n      isAffectedBySubmissionPause\n    }\n  }\n}",
        "inputs": {}
    },
    "gameDetails": {
        "kind": "query",
        "name": "DeveloperGetGameDetails",
        "document": "query DeveloperGetGameDetails {\n  tags {\n    id\n    name\n    isCore\n    defaultSlug\n  }\n  categories {\n    id\n    name\n  }\n}",
        "inputs": {}
    },
    "gameBusiness": {
        "kind": "query",
        "name": "GetGameBusiness",
        "document": "query GetGameBusiness($id: Int!) {\n  game(id: $id) {\n    id\n    name {\n      ...TranslatedEntryFragment\n    }\n    slug\n    developer\n    loaderType\n    loaderConfigJson\n    isSelfHosted\n    iosFriendly\n    isOriginal\n    isIap\n    androidFriendly\n    status\n    collection\n    categoryId\n    preroll\n    score\n    mobileScore\n    meta {\n      addedOn\n      createdOn\n      updatedOn\n      lastFileUpdatedOn\n    }\n    averagePlaytimeInSeconds\n    playsThisWeek\n    revenueShareAgreements {\n      ingameShare\n      prerollShare\n      outgameShare\n      iapShare\n      agreedOn\n      endsOn\n    }\n    stats7Days: devStats(period: LAST_7_DAYS) {\n      ...GameBusinessStatsFragment\n    }\n    stats30Days: devStats(period: LAST_30_DAYS) {\n      revenue {\n        ingame\n        outgame\n        preroll\n        total\n        iap\n        admob\n        googleIap\n      }\n      analytics {\n        pageviews\n      }\n    }\n    statsAllTime: devStats(period: ALL_TIME) {\n      ...GameBusinessStatsFragment\n    }\n    sdkUsage {\n      sdkInit\n      rewardedAd\n      midgameAd\n      banner\n      responsiveBanner\n    }\n    positiveVotes\n    totalVotes\n    businessTier\n    user {\n      id\n      email\n      name\n      publicProfile {\n        displayName\n      }\n    }\n    seoKeyword\n    seoDescriptionStatus {\n      status\n      date\n    }\n    exclusiveAutoRenew\n    submission {\n      assignee {\n        name\n      }\n      businessAssignee {\n        name\n      }\n      isInvited\n    }\n  }\n}\n\nfragment TranslatedEntryFragment on TranslatedEntry {\n  locale\n  text\n}\n\nfragment GameBusinessStatsFragment on GameDevStats {\n  from\n  until\n  revenue {\n    ingame\n    outgame\n    preroll\n    total\n    iap\n    admob\n    googleIap\n  }\n  analytics {\n    pageviews\n    users\n    avgTimeOnPage\n  }\n}",
        "inputs": {}
    },
    "submissionCreate": {
        "kind": "mutation",
        "name": "developerSubmissionCreate",
        "document": "mutation developerSubmissionCreate($input: DeveloperSubmissionCreateInput!) {\n  developerSubmissionCreate(input: $input) {\n    id\n    slug\n    gameBuilds {\n      ...GameBuildFragment\n    }\n  }\n}\n\nfragment GameBuildFragment on GameBuild {\n  id\n  gameId\n  createdAt\n  status\n  loaderType\n  loaderConfigJson\n  gameframeConfigJson\n  files {\n    ...GameFileFragment\n  }\n  apsConfig {\n    progressType\n  }\n  unityConfig {\n    saveFileNames\n  }\n  totalFileSize\n  s3Location\n  fullscreen\n  iosFriendly\n  iosAppFriendly\n  androidFriendly\n  androidAppFriendly\n  isEligibleForMobileHomepage\n  chromebookFriendly\n  safariFriendly\n  hasIap\n  hasLeaderboard\n  mobileOrientation\n  allowEmbed\n  sandbox\n  platformAudioMuteSupported\n  qaResult {\n    ...QAResultFragment\n  }\n  adminQaResult {\n    ...QAResultFragment\n  }\n  updateNotes\n  statusChanges {\n    status\n    changedOn\n    authorName\n    isFullLaunch\n  }\n  feedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n}\n\nfragment GameFileFragment on GameFile {\n  uploadFileId\n  fileName\n  publicUrl\n  size\n}\n\nfragment QAResultFragment on QAResult {\n  detectedSDKFunctionality\n  basicRequirements {\n    ...QABasicRequirementsFragment\n  }\n  fullRequirements {\n    ...QAFullRequirementsFragment\n  }\n  SDKImplemented\n  adScenario\n  SDKInfo {\n    sdkType\n    version\n    wrapper {\n      engine\n      sdkVersion\n    }\n  }\n  initialLoadSizeBytes\n  maxUsedMemoryBytes\n  sdkLoadedFromUs\n  SDKFeatures\n  failedSDKFeatures\n  unfulfilledMainRequirements\n}\n\nfragment QABasicRequirementsFragment on BasicRequirements {\n  initialDownloadSize\n  initialLoadTime\n  firstGameplayStart\n  gameplayChecks\n  noExternalAds\n  noExternalLogin\n  chromeEdgeFriendly\n  mobileFriendly\n  gameplayStart\n  runsOnCrazyGamesDomains\n  inviteLinkFunctionalityUsed\n  inviteButtonFunctionalityUsed\n  inviteButtonUsedCorrectly\n  isInstantMultiplayerSupported\n  hasChat\n  friendInvitationFlows\n  retainsFriendsInLobby\n  supportsDisableChat\n  mentionsTermsAndPrivacy\n  joinRoomListenerUsed\n  usesUpdateMultiplerRoomData\n}\n\nfragment QAFullRequirementsFragment on FullRequirements {\n  startsAndStopsGameplay\n  landsUserInGameplay\n  adheresToAdsRequirements\n  progressLinkedToCzyAccount\n  useCzyUsernameAndAvatar\n  automaticLogicCzyUsers\n  getXsollaUserToken\n  IAPWorksCorrectly\n  chromebookFriendly\n  adsPlacedCorrectly\n  midgameAd\n  rewardedAd\n  banner\n  adBlockSupported\n  savesAndLoadsProgress\n  usesUnityCustomBuild\n  submitScore\n  audioChanged\n}",
        "inputs": {
            "DeveloperSubmissionCreateInput": "{ gameName: String!, gameLoaderType: GameLoaderType!, gameFiles: [UploadedFileInput!]!, fullscreen: SubmissionFullscreen!, isIOSFriendly: Boolean!, isAndroidFriendly: Boolean!, orientation: SubmissionOrientation, iframeLink: String, unitySaveFileNames: [String!], apsDetail: APSDetailsInput!, hasIAP: Boolean!, hasLeaderboard: Boolean!, leaderboardGuide: String, leaderboardOptions: String, isChromebookFriendly: Boolean!, platformAudioMuteSupported: Boolean!, multiplayerOptions: MultiplayerOptionsInput, gameJamId: GameJamId, invitationId: UUID }",
            "UploadedFileInput": "{ uploadId: String!, size: Int!, path: String! }",
            "SubmissionFullscreen": "NOT_SUPPORTED | SUPPORTED | ADDS_VALUE | REQUIRED",
            "SubmissionOrientation": "PORTRAIT | LANDSCAPE | BOTH",
            "APSDetailsInput": "{ progressType: ProgressSaveType! }",
            "ProgressSaveType": "UNKNOWN | PLAYERPREFS | CUSTOM | LOCALSTORAGE | NO | NOTNEEDED | INGAME | INGAMEAUTOLOGIN | SDKPS",
            "MultiplayerOptionsInput": "{ isMultiplayer: Boolean, supportsInstantJoin: Boolean, hasModeratedChat: Boolean, supportsPrivateLobby: Boolean, instantJoinLaunchesInPrivateLobby: Boolean, minLobbySize: Int, maxLobbySize: Int }"
        }
    },
    "submissionUpdate": {
        "kind": "mutation",
        "name": "developerSubmissionUpdate",
        "document": "mutation developerSubmissionUpdate($input: DeveloperSubmissionUpdateInput!) {\n  developerSubmissionUpdate(input: $input) {\n    ...FullSubmissionFragment\n  }\n}\n\nfragment FullSubmissionFragment on Submission {\n  id\n  slug\n  gameName\n  gameStatus\n  categoryId\n  categoryName\n  tagIds\n  description\n  controls\n  marketingCreativesUrl\n  steamStoreLink\n  appStoreLink\n  playStoreLink\n  playStoreDownloads\n  appStoreDownloads\n  steamDownloads\n  status\n  businessStatus\n  hadBasicLaunch\n  isOnBasicLaunch\n  hasMetrics\n  canRunArtworkExperiments\n  businessAssignee {\n    email\n  }\n  createdAt\n  submittedOn\n  slug\n  mobileFriendly\n  hasActiveArtworkExperiment\n  hasPendingBuildUpdate\n  hasPendingArtUpdate\n  artworkVersions {\n    ...GameArtworkFragment\n  }\n  landscapeCover {\n    path\n    temporaryUrl(preferPath: true)\n  }\n  filesChanged\n  iframeLinkChanged\n  developer {\n    id\n    hasReleaseRights\n  }\n  multiplayerOptions {\n    isMultiplayer\n    supportsInstantJoin\n    hasModeratedChat\n    supportsPrivateLobby\n    instantJoinLaunchesInPrivateLobby\n    minLobbySize\n    maxLobbySize\n  }\n  gameBuilds {\n    ...GameBuildFragment\n  }\n  rawRevenueShareOptions\n  revenueShareVersion\n  isInvited\n  isFullLaunch\n  basicLaunchOn\n  basicLaunchExtendedOn\n  basicLaunchRestartedByDeveloperOn\n  basicLaunchExpiresOn\n  basicLaunchEffectiveEndsOn\n  legalFormStatus\n  statusChanges {\n    status\n    changedOn\n    isFullLaunch\n  }\n  game {\n    id\n    addedOn\n    allowIap\n    allowLeaderboard\n    hasLeaderboard\n    rawLeaderboardOptions\n    leaderboardFlaggingDisabled\n    leaderboardAutoDeleteFlaggedScores\n    leaderboardGuide {\n      ...TranslatedEntryFragment\n    }\n  }\n  acceptedTermsVersion\n  gameJamId\n  skipFileChecks\n  generalFeedback {\n    id\n    authorId\n    authorName\n    text\n    isFixed\n    deadline\n    createdAt\n  }\n  currentArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  allArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  currentBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  allBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  rejectionFeedback\n  toolsUsed\n  toolsUsedOther\n  isFastLane\n}\n\nfragment GameArtworkFragment on GameArtwork {\n  id\n  status\n  isVariant\n  createdAt\n  updatedAt\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  covers {\n    cover16x9 {\n      ...ArtworkCoverFragment\n    }\n    cover2x3 {\n      ...ArtworkCoverFragment\n    }\n    cover1x1 {\n      ...ArtworkCoverFragment\n    }\n  }\n  videos {\n    landscape {\n      ...ArtworkVideoFragment\n    }\n    portrait {\n      ...ArtworkVideoFragment\n    }\n  }\n  artFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n    authorName\n  }\n}\n\nfragment ArtworkCoverFragment on ArtworkCover {\n  path\n  uploadId\n  tempPath\n  temporaryUrl\n  size\n}\n\nfragment ArtworkVideoFragment on ArtworkVideo {\n  original\n  thumbnail\n  sizes\n  blurredVideos\n}\n\nfragment GameBuildFragment on GameBuild {\n  id\n  gameId\n  createdAt\n  status\n  loaderType\n  loaderConfigJson\n  gameframeConfigJson\n  files {\n    ...GameFileFragment\n  }\n  apsConfig {\n    progressType\n  }\n  unityConfig {\n    saveFileNames\n  }\n  totalFileSize\n  s3Location\n  fullscreen\n  iosFriendly\n  iosAppFriendly\n  androidFriendly\n  androidAppFriendly\n  isEligibleForMobileHomepage\n  chromebookFriendly\n  safariFriendly\n  hasIap\n  hasLeaderboard\n  mobileOrientation\n  allowEmbed\n  sandbox\n  platformAudioMuteSupported\n  qaResult {\n    ...QAResultFragment\n  }\n  adminQaResult {\n    ...QAResultFragment\n  }\n  updateNotes\n  statusChanges {\n    status\n    changedOn\n    authorName\n    isFullLaunch\n  }\n  feedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n}\n\nfragment GameFileFragment on GameFile {\n  uploadFileId\n  fileName\n  publicUrl\n  size\n}\n\nfragment QAResultFragment on QAResult {\n  detectedSDKFunctionality\n  basicRequirements {\n    ...QABasicRequirementsFragment\n  }\n  fullRequirements {\n    ...QAFullRequirementsFragment\n  }\n  SDKImplemented\n  adScenario\n  SDKInfo {\n    sdkType\n    version\n    wrapper {\n      engine\n      sdkVersion\n    }\n  }\n  initialLoadSizeBytes\n  maxUsedMemoryBytes\n  sdkLoadedFromUs\n  SDKFeatures\n  failedSDKFeatures\n  unfulfilledMainRequirements\n}\n\nfragment QABasicRequirementsFragment on BasicRequirements {\n  initialDownloadSize\n  initialLoadTime\n  firstGameplayStart\n  gameplayChecks\n  noExternalAds\n  noExternalLogin\n  chromeEdgeFriendly\n  mobileFriendly\n  gameplayStart\n  runsOnCrazyGamesDomains\n  inviteLinkFunctionalityUsed\n  inviteButtonFunctionalityUsed\n  inviteButtonUsedCorrectly\n  isInstantMultiplayerSupported\n  hasChat\n  friendInvitationFlows\n  retainsFriendsInLobby\n  supportsDisableChat\n  mentionsTermsAndPrivacy\n  joinRoomListenerUsed\n  usesUpdateMultiplerRoomData\n}\n\nfragment QAFullRequirementsFragment on FullRequirements {\n  startsAndStopsGameplay\n  landsUserInGameplay\n  adheresToAdsRequirements\n  progressLinkedToCzyAccount\n  useCzyUsernameAndAvatar\n  automaticLogicCzyUsers\n  getXsollaUserToken\n  IAPWorksCorrectly\n  chromebookFriendly\n  adsPlacedCorrectly\n  midgameAd\n  rewardedAd\n  banner\n  adBlockSupported\n  savesAndLoadsProgress\n  usesUnityCustomBuild\n  submitScore\n  audioChanged\n}\n\nfragment TranslatedEntryFragment on TranslatedEntry {\n  locale\n  text\n}",
        "inputs": {
            "DeveloperSubmissionUpdateInput": "{ id: UUID!, gameFiles: [UploadedFileInput!]!, gameName: String!, categoryId: UUID, tagIds: [UUID!], description: String, controls: String, gameLoaderType: GameLoaderType!, fullscreen: SubmissionFullscreen!, isIOSFriendly: Boolean!, isAndroidFriendly: Boolean!, orientation: SubmissionOrientation, marketingCreativesUrl: String, steamStoreLink: String, appStoreLink: String, playStoreLink: String, iframeLink: String, unitySaveFileNames: [String!], apsDetail: APSDetailsInput!, playStoreDownloads: Int, appStoreDownloads: Int, steamDownloads: Int, hasIAP: Boolean!, hasLeaderboard: Boolean!, leaderboardGuide: String, leaderboardOptions: String, isChromebookFriendly: Boolean!, platformAudioMuteSupported: Boolean!, multiplayerOptions: MultiplayerOptionsInput, gameJamId: GameJamId, updateStep: SubmissionUpdateStep!, allowEmbed: Boolean!, toolsUsed: [String!], toolsUsedOther: String }",
            "UploadedFileInput": "{ uploadId: String!, size: Int!, path: String! }",
            "SubmissionFullscreen": "NOT_SUPPORTED | SUPPORTED | ADDS_VALUE | REQUIRED",
            "SubmissionOrientation": "PORTRAIT | LANDSCAPE | BOTH",
            "APSDetailsInput": "{ progressType: ProgressSaveType! }",
            "ProgressSaveType": "UNKNOWN | PLAYERPREFS | CUSTOM | LOCALSTORAGE | NO | NOTNEEDED | INGAME | INGAMEAUTOLOGIN | SDKPS",
            "MultiplayerOptionsInput": "{ isMultiplayer: Boolean, supportsInstantJoin: Boolean, hasModeratedChat: Boolean, supportsPrivateLobby: Boolean, instantJoinLaunchesInPrivateLobby: Boolean, minLobbySize: Int, maxLobbySize: Int }",
            "SubmissionUpdateStep": "baseInfo | details | fullEdit | iframe"
        }
    },
    "submissionUpdateArt": {
        "kind": "mutation",
        "name": "DeveloperSubmissionUpdateArt",
        "document": "mutation DeveloperSubmissionUpdateArt($input: DeveloperSubmissionUpdateArtInput!) {\n  developerSubmissionUpdateArt(input: $input) {\n    ...FullSubmissionFragment\n  }\n}\n\nfragment FullSubmissionFragment on Submission {\n  id\n  slug\n  gameName\n  gameStatus\n  categoryId\n  categoryName\n  tagIds\n  description\n  controls\n  marketingCreativesUrl\n  steamStoreLink\n  appStoreLink\n  playStoreLink\n  playStoreDownloads\n  appStoreDownloads\n  steamDownloads\n  status\n  businessStatus\n  hadBasicLaunch\n  isOnBasicLaunch\n  hasMetrics\n  canRunArtworkExperiments\n  businessAssignee {\n    email\n  }\n  createdAt\n  submittedOn\n  slug\n  mobileFriendly\n  hasActiveArtworkExperiment\n  hasPendingBuildUpdate\n  hasPendingArtUpdate\n  artworkVersions {\n    ...GameArtworkFragment\n  }\n  landscapeCover {\n    path\n    temporaryUrl(preferPath: true)\n  }\n  filesChanged\n  iframeLinkChanged\n  developer {\n    id\n    hasReleaseRights\n  }\n  multiplayerOptions {\n    isMultiplayer\n    supportsInstantJoin\n    hasModeratedChat\n    supportsPrivateLobby\n    instantJoinLaunchesInPrivateLobby\n    minLobbySize\n    maxLobbySize\n  }\n  gameBuilds {\n    ...GameBuildFragment\n  }\n  rawRevenueShareOptions\n  revenueShareVersion\n  isInvited\n  isFullLaunch\n  basicLaunchOn\n  basicLaunchExtendedOn\n  basicLaunchRestartedByDeveloperOn\n  basicLaunchExpiresOn\n  basicLaunchEffectiveEndsOn\n  legalFormStatus\n  statusChanges {\n    status\n    changedOn\n    isFullLaunch\n  }\n  game {\n    id\n    addedOn\n    allowIap\n    allowLeaderboard\n    hasLeaderboard\n    rawLeaderboardOptions\n    leaderboardFlaggingDisabled\n    leaderboardAutoDeleteFlaggedScores\n    leaderboardGuide {\n      ...TranslatedEntryFragment\n    }\n  }\n  acceptedTermsVersion\n  gameJamId\n  skipFileChecks\n  generalFeedback {\n    id\n    authorId\n    authorName\n    text\n    isFixed\n    deadline\n    createdAt\n  }\n  currentArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  allArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  currentBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  allBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  rejectionFeedback\n  toolsUsed\n  toolsUsedOther\n  isFastLane\n}\n\nfragment GameArtworkFragment on GameArtwork {\n  id\n  status\n  isVariant\n  createdAt\n  updatedAt\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  covers {\n    cover16x9 {\n      ...ArtworkCoverFragment\n    }\n    cover2x3 {\n      ...ArtworkCoverFragment\n    }\n    cover1x1 {\n      ...ArtworkCoverFragment\n    }\n  }\n  videos {\n    landscape {\n      ...ArtworkVideoFragment\n    }\n    portrait {\n      ...ArtworkVideoFragment\n    }\n  }\n  artFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n    authorName\n  }\n}\n\nfragment ArtworkCoverFragment on ArtworkCover {\n  path\n  uploadId\n  tempPath\n  temporaryUrl\n  size\n}\n\nfragment ArtworkVideoFragment on ArtworkVideo {\n  original\n  thumbnail\n  sizes\n  blurredVideos\n}\n\nfragment GameBuildFragment on GameBuild {\n  id\n  gameId\n  createdAt\n  status\n  loaderType\n  loaderConfigJson\n  gameframeConfigJson\n  files {\n    ...GameFileFragment\n  }\n  apsConfig {\n    progressType\n  }\n  unityConfig {\n    saveFileNames\n  }\n  totalFileSize\n  s3Location\n  fullscreen\n  iosFriendly\n  iosAppFriendly\n  androidFriendly\n  androidAppFriendly\n  isEligibleForMobileHomepage\n  chromebookFriendly\n  safariFriendly\n  hasIap\n  hasLeaderboard\n  mobileOrientation\n  allowEmbed\n  sandbox\n  platformAudioMuteSupported\n  qaResult {\n    ...QAResultFragment\n  }\n  adminQaResult {\n    ...QAResultFragment\n  }\n  updateNotes\n  statusChanges {\n    status\n    changedOn\n    authorName\n    isFullLaunch\n  }\n  feedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n}\n\nfragment GameFileFragment on GameFile {\n  uploadFileId\n  fileName\n  publicUrl\n  size\n}\n\nfragment QAResultFragment on QAResult {\n  detectedSDKFunctionality\n  basicRequirements {\n    ...QABasicRequirementsFragment\n  }\n  fullRequirements {\n    ...QAFullRequirementsFragment\n  }\n  SDKImplemented\n  adScenario\n  SDKInfo {\n    sdkType\n    version\n    wrapper {\n      engine\n      sdkVersion\n    }\n  }\n  initialLoadSizeBytes\n  maxUsedMemoryBytes\n  sdkLoadedFromUs\n  SDKFeatures\n  failedSDKFeatures\n  unfulfilledMainRequirements\n}\n\nfragment QABasicRequirementsFragment on BasicRequirements {\n  initialDownloadSize\n  initialLoadTime\n  firstGameplayStart\n  gameplayChecks\n  noExternalAds\n  noExternalLogin\n  chromeEdgeFriendly\n  mobileFriendly\n  gameplayStart\n  runsOnCrazyGamesDomains\n  inviteLinkFunctionalityUsed\n  inviteButtonFunctionalityUsed\n  inviteButtonUsedCorrectly\n  isInstantMultiplayerSupported\n  hasChat\n  friendInvitationFlows\n  retainsFriendsInLobby\n  supportsDisableChat\n  mentionsTermsAndPrivacy\n  joinRoomListenerUsed\n  usesUpdateMultiplerRoomData\n}\n\nfragment QAFullRequirementsFragment on FullRequirements {\n  startsAndStopsGameplay\n  landsUserInGameplay\n  adheresToAdsRequirements\n  progressLinkedToCzyAccount\n  useCzyUsernameAndAvatar\n  automaticLogicCzyUsers\n  getXsollaUserToken\n  IAPWorksCorrectly\n  chromebookFriendly\n  adsPlacedCorrectly\n  midgameAd\n  rewardedAd\n  banner\n  adBlockSupported\n  savesAndLoadsProgress\n  usesUnityCustomBuild\n  submitScore\n  audioChanged\n}\n\nfragment TranslatedEntryFragment on TranslatedEntry {\n  locale\n  text\n}",
        "inputs": {
            "DeveloperSubmissionUpdateArtInput": "{ id: UUID!, gameCovers: [GameCoverWithUploadedFileInput!]!, gameVideos: ArtVideoInput }",
            "GameCoverWithUploadedFileInput": "{ size: GameCoverResolution!, uploadedFile: UploadedFileInput }",
            "UploadedFileInput": "{ uploadId: String!, size: Int!, path: String! }",
            "ArtVideoInput": "{ videoThumbnail: String, videoOriginal: String, portraitVideoThumbnail: String, portraitVideoOriginal: String }"
        }
    },
    "submissionUpdateMarketingCreatives": {
        "kind": "mutation",
        "name": "developerSubmissionUpdateMarketingCreatives",
        "document": "mutation developerSubmissionUpdateMarketingCreatives($input: DeveloperSubmissionUpdateMarketingCreativesInput!) {\n  developerSubmissionUpdateMarketingCreatives(input: $input) {\n    ...FullSubmissionFragment\n  }\n}\n\nfragment FullSubmissionFragment on Submission {\n  id\n  slug\n  gameName\n  gameStatus\n  categoryId\n  categoryName\n  tagIds\n  description\n  controls\n  marketingCreativesUrl\n  steamStoreLink\n  appStoreLink\n  playStoreLink\n  playStoreDownloads\n  appStoreDownloads\n  steamDownloads\n  status\n  businessStatus\n  hadBasicLaunch\n  isOnBasicLaunch\n  hasMetrics\n  canRunArtworkExperiments\n  businessAssignee {\n    email\n  }\n  createdAt\n  submittedOn\n  slug\n  mobileFriendly\n  hasActiveArtworkExperiment\n  hasPendingBuildUpdate\n  hasPendingArtUpdate\n  artworkVersions {\n    ...GameArtworkFragment\n  }\n  landscapeCover {\n    path\n    temporaryUrl(preferPath: true)\n  }\n  filesChanged\n  iframeLinkChanged\n  developer {\n    id\n    hasReleaseRights\n  }\n  multiplayerOptions {\n    isMultiplayer\n    supportsInstantJoin\n    hasModeratedChat\n    supportsPrivateLobby\n    instantJoinLaunchesInPrivateLobby\n    minLobbySize\n    maxLobbySize\n  }\n  gameBuilds {\n    ...GameBuildFragment\n  }\n  rawRevenueShareOptions\n  revenueShareVersion\n  isInvited\n  isFullLaunch\n  basicLaunchOn\n  basicLaunchExtendedOn\n  basicLaunchRestartedByDeveloperOn\n  basicLaunchExpiresOn\n  basicLaunchEffectiveEndsOn\n  legalFormStatus\n  statusChanges {\n    status\n    changedOn\n    isFullLaunch\n  }\n  game {\n    id\n    addedOn\n    allowIap\n    allowLeaderboard\n    hasLeaderboard\n    rawLeaderboardOptions\n    leaderboardFlaggingDisabled\n    leaderboardAutoDeleteFlaggedScores\n    leaderboardGuide {\n      ...TranslatedEntryFragment\n    }\n  }\n  acceptedTermsVersion\n  gameJamId\n  skipFileChecks\n  generalFeedback {\n    id\n    authorId\n    authorName\n    text\n    isFixed\n    deadline\n    createdAt\n  }\n  currentArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  allArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  currentBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  allBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  rejectionFeedback\n  toolsUsed\n  toolsUsedOther\n  isFastLane\n}\n\nfragment GameArtworkFragment on GameArtwork {\n  id\n  status\n  isVariant\n  createdAt\n  updatedAt\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  covers {\n    cover16x9 {\n      ...ArtworkCoverFragment\n    }\n    cover2x3 {\n      ...ArtworkCoverFragment\n    }\n    cover1x1 {\n      ...ArtworkCoverFragment\n    }\n  }\n  videos {\n    landscape {\n      ...ArtworkVideoFragment\n    }\n    portrait {\n      ...ArtworkVideoFragment\n    }\n  }\n  artFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n    authorName\n  }\n}\n\nfragment ArtworkCoverFragment on ArtworkCover {\n  path\n  uploadId\n  tempPath\n  temporaryUrl\n  size\n}\n\nfragment ArtworkVideoFragment on ArtworkVideo {\n  original\n  thumbnail\n  sizes\n  blurredVideos\n}\n\nfragment GameBuildFragment on GameBuild {\n  id\n  gameId\n  createdAt\n  status\n  loaderType\n  loaderConfigJson\n  gameframeConfigJson\n  files {\n    ...GameFileFragment\n  }\n  apsConfig {\n    progressType\n  }\n  unityConfig {\n    saveFileNames\n  }\n  totalFileSize\n  s3Location\n  fullscreen\n  iosFriendly\n  iosAppFriendly\n  androidFriendly\n  androidAppFriendly\n  isEligibleForMobileHomepage\n  chromebookFriendly\n  safariFriendly\n  hasIap\n  hasLeaderboard\n  mobileOrientation\n  allowEmbed\n  sandbox\n  platformAudioMuteSupported\n  qaResult {\n    ...QAResultFragment\n  }\n  adminQaResult {\n    ...QAResultFragment\n  }\n  updateNotes\n  statusChanges {\n    status\n    changedOn\n    authorName\n    isFullLaunch\n  }\n  feedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n}\n\nfragment GameFileFragment on GameFile {\n  uploadFileId\n  fileName\n  publicUrl\n  size\n}\n\nfragment QAResultFragment on QAResult {\n  detectedSDKFunctionality\n  basicRequirements {\n    ...QABasicRequirementsFragment\n  }\n  fullRequirements {\n    ...QAFullRequirementsFragment\n  }\n  SDKImplemented\n  adScenario\n  SDKInfo {\n    sdkType\n    version\n    wrapper {\n      engine\n      sdkVersion\n    }\n  }\n  initialLoadSizeBytes\n  maxUsedMemoryBytes\n  sdkLoadedFromUs\n  SDKFeatures\n  failedSDKFeatures\n  unfulfilledMainRequirements\n}\n\nfragment QABasicRequirementsFragment on BasicRequirements {\n  initialDownloadSize\n  initialLoadTime\n  firstGameplayStart\n  gameplayChecks\n  noExternalAds\n  noExternalLogin\n  chromeEdgeFriendly\n  mobileFriendly\n  gameplayStart\n  runsOnCrazyGamesDomains\n  inviteLinkFunctionalityUsed\n  inviteButtonFunctionalityUsed\n  inviteButtonUsedCorrectly\n  isInstantMultiplayerSupported\n  hasChat\n  friendInvitationFlows\n  retainsFriendsInLobby\n  supportsDisableChat\n  mentionsTermsAndPrivacy\n  joinRoomListenerUsed\n  usesUpdateMultiplerRoomData\n}\n\nfragment QAFullRequirementsFragment on FullRequirements {\n  startsAndStopsGameplay\n  landsUserInGameplay\n  adheresToAdsRequirements\n  progressLinkedToCzyAccount\n  useCzyUsernameAndAvatar\n  automaticLogicCzyUsers\n  getXsollaUserToken\n  IAPWorksCorrectly\n  chromebookFriendly\n  adsPlacedCorrectly\n  midgameAd\n  rewardedAd\n  banner\n  adBlockSupported\n  savesAndLoadsProgress\n  usesUnityCustomBuild\n  submitScore\n  audioChanged\n}\n\nfragment TranslatedEntryFragment on TranslatedEntry {\n  locale\n  text\n}",
        "inputs": {
            "DeveloperSubmissionUpdateMarketingCreativesInput": "{ id: UUID!, marketingCreativesUrl: String }"
        }
    },
    "submissionUpdateLegalForm": {
        "kind": "mutation",
        "name": "developerSubmissionUpdateLegalForm",
        "document": "mutation developerSubmissionUpdateLegalForm($input: DeveloperSubmissionUpdateLegalFormInput!) {\n  developerSubmissionUpdateLegalForm(input: $input) {\n    id\n  }\n}",
        "inputs": {
            "DeveloperSubmissionUpdateLegalFormInput": "{ id: String!, revenueShareInputV3: RevenueShareInputV3! }",
            "RevenueShareInputV3": "{ isEligible: Boolean!, makeExclusive: Boolean!, hasImplementedSDK: Boolean!, suitableForChildren: Boolean!, hasCustomContract: Boolean! }"
        }
    },
    "submissionSubmitForApproval": {
        "kind": "mutation",
        "name": "DeveloperSubmissionSubmitForApproval",
        "document": "mutation DeveloperSubmissionSubmitForApproval($input: DeveloperSubmissionSubmitForApprovalInput!) {\n  developerSubmissionSubmitForApproval(input: $input) {\n    submission {\n      id\n    }\n    isFirstSubmission\n  }\n}",
        "inputs": {
            "DeveloperSubmissionSubmitForApprovalInput": "{ id: String! }"
        }
    },
    "submissionRelease": {
        "kind": "mutation",
        "name": "DeveloperSubmissionRelease",
        "document": "mutation DeveloperSubmissionRelease($input: DeveloperSubmissionReleaseInput!) {\n  developerSubmissionRelease(input: $input) {\n    id\n  }\n}",
        "inputs": {
            "DeveloperSubmissionReleaseInput": "{ id: String! }"
        }
    },
    "submissionRestartBasicLaunch": {
        "kind": "mutation",
        "name": "DeveloperSubmissionRestartBasicLaunch",
        "document": "mutation DeveloperSubmissionRestartBasicLaunch($input: DeveloperSubmissionRestartBasicLaunchInput!) {\n  developerSubmissionRestartBasicLaunch(input: $input) {\n    id\n  }\n}",
        "inputs": {
            "DeveloperSubmissionRestartBasicLaunchInput": "{ id: String! }"
        }
    },
    "submissionDelete": {
        "kind": "mutation",
        "name": "DeveloperSubmissionDelete",
        "document": "mutation DeveloperSubmissionDelete($input: DeveloperSubmissionDeleteInput!) {\n  developerSubmissionDelete(input: $input) {\n    id\n  }\n}",
        "inputs": {
            "DeveloperSubmissionDeleteInput": "{ id: String! }"
        }
    },
    "submissionAddQAResultAndNote": {
        "kind": "mutation",
        "name": "developerSubmissionAddQAResultAndNote",
        "document": "mutation developerSubmissionAddQAResultAndNote($input: DeveloperSubmissionAddQAResultAndNoteInput!) {\n  developerSubmissionAddQAResultAndNote(input: $input) {\n    id\n  }\n}",
        "inputs": {
            "DeveloperSubmissionAddQAResultAndNoteInput": "{ id: UUID!, gameBuildId: UUID!, qaResult: DeveloperQAResultInput!, updateNoteText: String! }",
            "DeveloperQAResultInput": "{ detectedSDKFunctionality: [SDKFunctionalityName!], basicRequirements: BasicRequirementsInput!, fullRequirements: FullRequirementsInput!, SDKInfo: SDKInfoInput, adScenario: String, SDKImplemented: Boolean!, initialLoadSizeBytes: Int, loadTimeSeconds: Float, sdkLoadedFromUs: Boolean, maxUsedMemoryBytes: Int }",
            "SDKFunctionalityName": "requestMidgameAd | requestRewardedAd | requestBanner | requestResponsiveBanner | clearBanner | clearAllBanners | happytime | gameplayStart | gameplayStop | loadingStart | loadingStop | inviteLink | showInviteButton | hideInviteButton | updateMultiplayerRoomData | joinRoomListener | audioChanged | reportGameCompletedPercentage | showAuthPrompt | showAccountLinkPrompt | getUser | getUserToken | getXsollaUserToken | authListener | submitScore | clear | getItem | removeItem | setItem | trackOrder | dailyEvent | showDailyPrompt | hideDailyPrompt | getDailyState | completeDailyPuzzle | addDailyFreeze | repairDailyStreak | getDailyGuestId",
            "BasicRequirementsInput": "{ initialDownloadSize: Boolean, initialLoadTime: Boolean, firstGameplayStart: Boolean, gameplayChecks: Boolean, noExternalAds: Boolean, noExternalLogin: Boolean, chromeEdgeFriendly: Boolean, mobileFriendly: Boolean, gameplayStart: Boolean, runsOnCrazyGamesDomains: Boolean, inviteLinkFunctionalityUsed: Boolean, inviteButtonFunctionalityUsed: Boolean, inviteButtonUsedCorrectly: Boolean, isInstantMultiplayerSupported: Boolean, hasChat: ChatFunctionality, friendInvitationFlows: Boolean, retainsFriendsInLobby: Boolean, supportsDisableChat: Boolean, mentionsTermsAndPrivacy: Boolean, joinRoomListenerUsed: Boolean, usesUpdateMultiplerRoomData: Boolean }",
            "ChatFunctionality": "filtered | unmoderated | none",
            "FullRequirementsInput": "{ startsAndStopsGameplay: Boolean, landsUserInGameplay: Boolean, adheresToAdsRequirements: Boolean, progressLinkedToCzyAccount: Boolean, useCzyUsernameAndAvatar: Boolean, automaticLogicCzyUsers: Boolean, getXsollaUserToken: Boolean, IAPWorksCorrectly: Boolean, chromebookFriendly: Boolean, adsPlacedCorrectly: Boolean, midgameAd: Boolean, rewardedAd: Boolean, banner: Boolean, adBlockSupported: Boolean, savesAndLoadsProgress: Boolean, usesUnityCustomBuild: Boolean, submitScore: Boolean, audioChanged: Boolean }",
            "SDKInfoInput": "{ sdkType: SDKType!, version: String!, wrapper: SDKWrapperInfoInput }",
            "SDKWrapperInfoInput": "{ engine: SDKWrapperType!, sdkVersion: String! }"
        }
    },
    "gameBuildDelete": {
        "kind": "mutation",
        "name": "DeveloperGameBuildDelete",
        "document": "mutation DeveloperGameBuildDelete($input: DeveloperGameBuildDeleteInput!) {\n  developerGameBuildDelete(input: $input) {\n    id\n  }\n}",
        "inputs": {
            "DeveloperGameBuildDeleteInput": "{ id: String! }"
        }
    },
    "videoThumbnailCreate": {
        "kind": "mutation",
        "name": "createVideoThumbnail",
        "document": "mutation createVideoThumbnail($input: VideoThumbnailCreateInput!) {\n  videoThumbnailCreate(input: $input) {\n    thumbnail\n    original\n  }\n}",
        "inputs": {
            "VideoThumbnailCreateInput": "{ uploadId: String!, slug: String!, height: Int!, width: Int! }"
        }
    },
    "categories": {
        "kind": "query",
        "name": "GetCategories",
        "document": "query GetCategories {\n  categories {\n    id\n    defaultName\n    defaultSlug\n    thumbnailUrl(options: { h: 40 })\n    seoStatuses {\n      languageStatuses {\n        ...SeoLangStatusesFragment\n      }\n    }\n  }\n}\n\nfragment SeoLangStatusesFragment on SeoLangStatuses {\n  locale\n  description {\n    ...SeoLangStatusesItemFragment\n  }\n}\n\nfragment SeoLangStatusesItemFragment on SeoLangStatusesItem {\n  status\n  date\n}",
        "inputs": {}
    },
    "tags": {
        "kind": "query",
        "name": "GetTags",
        "document": "query GetTags {\n  tags {\n    id\n    defaultName\n    defaultSlug\n    thumbnailUrl(options: { h: 40 })\n    seoStatuses {\n      languageStatuses {\n        ...SeoLangStatusesFragment\n      }\n    }\n  }\n}\n\nfragment SeoLangStatusesFragment on SeoLangStatuses {\n  locale\n  description {\n    ...SeoLangStatusesItemFragment\n  }\n}\n\nfragment SeoLangStatusesItemFragment on SeoLangStatusesItem {\n  status\n  date\n}",
        "inputs": {}
    },
    "myGamesStats": {
        "kind": "query",
        "name": "myGamesStats",
        "document": "query myGamesStats($period: StatsForPeriod!, $options: StatsForPeriodOptionsInput) {\n  me {\n    id\n    ...GamesStatsFragment\n  }\n}\n\nfragment GamesStatsFragment on Developer {\n  games {\n    id\n    slug\n    name {\n      ...TranslatedEntryFragment\n    }\n    status\n    coverUrl\n    crazygamesUrl\n    devStats(period: $period, options: $options) {\n      from\n      until\n      revenueShare {\n        total\n        iap\n      }\n      analytics {\n        pageviews\n        users\n        avgTimeOnPage\n        rating\n        totalVotes\n        retentionD1\n        retentionD7\n        returningPlayers\n        avgConversion\n        avgLoadingTime\n        ctr\n        playsCrashRate\n        loadsCrashRate\n        crashPlayUsers\n        crashLoadUsers\n      }\n    }\n  }\n}\n\nfragment TranslatedEntryFragment on TranslatedEntry {\n  locale\n  text\n}",
        "inputs": {
            "StatsForPeriod": "YESTERDAY | LAST_7_DAYS | LAST_14_DAYS | LAST_30_DAYS | LAST_3_MONTHS | LAST_6_MONTHS | ALL_TIME | CUSTOM",
            "StatsForPeriodOptionsInput": "{ from: StartDate!, until: EndDate! }"
        }
    },
    "gameStats": {
        "kind": "query",
        "name": "developerGetGameStats",
        "document": "query developerGetGameStats($slug: String!, $period: StatsForPeriod!, $options: StatsForPeriodOptionsInput, $device: StatsDevice) {\n  gameBySlug(slug: $slug) {\n    id\n    slug\n    statsByDevice: devStats(period: $period, options: $options, device: $device) {\n      ...DevStatsFragment\n      gameplayFunnel {\n        step\n        users\n      }\n    }\n    globalStats: devStats(period: $period, options: $options) {\n      ...DevStatsFragment\n      revenueShare {\n        total\n        iap\n        googleIap\n      }\n      advertisementStats {\n        ...GameAdvertisementStatsFragment\n      }\n    }\n  }\n}\n\nfragment DevStatsFragment on GameDevStats {\n  analytics {\n    pageviews\n    users\n    avgTimeOnPage\n    impressions\n    ctr\n    rating\n    totalVotes\n    retentionD1\n    retentionD7\n    returningPlayers\n    avgConversion\n    avgLoadingTime\n    playsCrashRate\n    loadsCrashRate\n    crashPlayUsers\n    crashLoadUsers\n  }\n  benchmarks {\n    ...BenchmarkStatsFragment\n  }\n}\n\nfragment BenchmarkStatsFragment on DeveloperAnalyticsBenchmarks {\n  activePlayers {\n    ...BenchmarkFragment\n  }\n  newPlayers {\n    ...BenchmarkFragment\n  }\n  totalLtp {\n    ...BenchmarkFragment\n  }\n  weekLtp {\n    ...BenchmarkFragment\n  }\n  totalPlayings {\n    ...BenchmarkFragment\n  }\n  playingsTime {\n    ...BenchmarkFragment\n  }\n  loadingsTime {\n    ...BenchmarkFragment\n  }\n  classicD1 {\n    ...BenchmarkFragment\n  }\n  classicD7 {\n    ...BenchmarkFragment\n  }\n  classicD15 {\n    ...BenchmarkFragment\n  }\n  impressions {\n    ...BenchmarkFragment\n  }\n  clicks {\n    ...BenchmarkFragment\n  }\n  ctr {\n    ...BenchmarkFragment\n  }\n  conversion {\n    ...BenchmarkFragment\n  }\n  returningPlayers {\n    ...BenchmarkFragment\n  }\n}\n\nfragment BenchmarkFragment on Benchmark {\n  top20\n  average\n  top80\n}\n\nfragment GameAdvertisementStatsFragment on GameAdvertisementStats {\n  web {\n    adType\n    impressions\n  }\n  app {\n    adType\n    impressions\n  }\n}",
        "inputs": {
            "StatsForPeriod": "YESTERDAY | LAST_7_DAYS | LAST_14_DAYS | LAST_30_DAYS | LAST_3_MONTHS | LAST_6_MONTHS | ALL_TIME | CUSTOM",
            "StatsForPeriodOptionsInput": "{ from: StartDate!, until: EndDate! }",
            "StatsDevice": "desktop | mobile"
        }
    },
    "dailyGameStats": {
        "kind": "query",
        "name": "developerGetDailyGameStats",
        "document": "query developerGetDailyGameStats($slug: String!, $options: StatsForPeriodOptionsInput!) {\n  statsFreshness {\n    revenueLastImportedDay\n    adImpressionsLastImportedDay\n  }\n  gameBySlug(slug: $slug) {\n    id\n    dailyAdvertisementStats(options: $options) {\n      date\n      web {\n        adType\n        impressions\n      }\n      app {\n        adType\n        impressions\n      }\n    }\n    dailyRevenueStats(options: $options) {\n      date\n      revenueShareDaily {\n        total\n        iap\n        admob\n        googleIap\n      }\n    }\n    desktopDailyStats: dailyStats(options: $options, device: desktop) {\n      ...DailyStatsFragment\n    }\n    mobileDailyStats: dailyStats(options: $options, device: mobile) {\n      ...DailyStatsFragment\n    }\n    globalDailyStats: dailyStats(options: $options) {\n      ...DailyStatsFragment\n    }\n  }\n}\n\nfragment DailyStatsFragment on DailyDeveloperAnalytics {\n  date\n  pageviews\n  users\n  avgTimeOnPage\n  ctr\n  likes\n  dislikes\n  rating\n  totalVotes\n  impressions\n  retentionD1\n  retentionD7\n  returningPlayers\n  avgConversion\n  avgLoadingTime\n  playsCrashRate\n  loadsCrashRate\n  crashPlayUsers\n  crashLoadUsers\n  ctrStats {\n    clickOrigin\n    clicks\n    impressions\n  }\n}",
        "inputs": {
            "StatsForPeriodOptionsInput": "{ from: StartDate!, until: EndDate! }"
        }
    },
    "basicLaunchStats": {
        "kind": "query",
        "name": "developerGetBasicLaunchStats",
        "document": "query developerGetBasicLaunchStats($slug: String!) {\n  gameBySlug(slug: $slug) {\n    basicLaunchStatsAndBenchmarks {\n      basicLaunchStart\n      basicLaunchExpire\n      evaluationStart\n      evaluationEnd\n      totalPlays\n      scoringVersion\n      desktop {\n        ...LaunchPlatformMetrics\n      }\n      mobile {\n        ...LaunchPlatformMetrics\n      }\n    }\n  }\n}\n\nfragment LaunchPlatformMetrics on BasicLaunchPerformanceIndicators {\n  metrics {\n    averagePlaytime\n    retentionD1\n    gameplayConversion\n    ctr\n  }\n  benchmarks {\n    averagePlaytime\n    retentionD1\n    gameplayConversion\n    ctr\n  }\n}",
        "inputs": {}
    },
    "revenueBalances": {
        "kind": "query",
        "name": "GetMyGameRevenueBalances",
        "document": "query GetMyGameRevenueBalances($input: RevenueBalanceInput!) {\n  me {\n    games {\n      slug\n      id\n      revenueBalance: myRevenueBalance(input: $input) {\n        ...RevenueBalanceFragment\n      }\n    }\n    applicableGrpAgreement(input: $input) {\n      ...ApplicableGrpAgreementFragment\n    }\n  }\n}\n\nfragment RevenueBalanceFragment on RevenueBalance {\n  startOfMonthBalance\n  monthlyEarningsAds\n  monthlyEarningsIap\n  monthlyEarningsGoogleIap\n  manualAdjustment\n  grpAdjustment\n  amountInvoiced\n  endOfMonthBalance\n  manualAdjustments {\n    id\n    amount\n    note\n    createdAt\n    createdBy\n  }\n}\n\nfragment ApplicableGrpAgreementFragment on ApplicableDeveloperGrpAgreement {\n  agreement {\n    id\n    monthlyAmount\n    startDate\n    endDate\n    financeNotes\n    createdAt\n    updatedAt\n  }\n  adjustment {\n    month\n    year\n    amount\n  }\n}",
        "inputs": {
            "RevenueBalanceInput": "{ month: Int!, year: Int! }"
        }
    },
    "artworkVersions": {
        "kind": "query",
        "name": "GetDeveloperGameArtwork",
        "document": "query GetDeveloperGameArtwork($submissionId: String!) {\n  me {\n    id\n    submission(id: $submissionId) {\n      id\n      artworkVersions {\n        ...GameArtworkFragment\n      }\n    }\n  }\n}\n\nfragment GameArtworkFragment on GameArtwork {\n  id\n  status\n  isVariant\n  createdAt\n  updatedAt\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  covers {\n    cover16x9 {\n      ...ArtworkCoverFragment\n    }\n    cover2x3 {\n      ...ArtworkCoverFragment\n    }\n    cover1x1 {\n      ...ArtworkCoverFragment\n    }\n  }\n  videos {\n    landscape {\n      ...ArtworkVideoFragment\n    }\n    portrait {\n      ...ArtworkVideoFragment\n    }\n  }\n  artFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n    authorName\n  }\n}\n\nfragment ArtworkCoverFragment on ArtworkCover {\n  path\n  uploadId\n  tempPath\n  temporaryUrl\n  size\n}\n\nfragment ArtworkVideoFragment on ArtworkVideo {\n  original\n  thumbnail\n  sizes\n  blurredVideos\n}",
        "inputs": {}
    },
    "artworkExperiments": {
        "kind": "query",
        "name": "GetDeveloperArtworkExperiments",
        "document": "query GetDeveloperArtworkExperiments($submissionId: String!) {\n  me {\n    id\n    submission(id: $submissionId) {\n      id\n      artworkExperiments {\n        ...ArtworkExperimentFragment\n      }\n    }\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}",
        "inputs": {}
    },
    "artworkExperiment": {
        "kind": "query",
        "name": "GetDeveloperArtworkExperiment",
        "document": "query GetDeveloperArtworkExperiment($submissionId: String!, $experimentId: UUID!) {\n  me {\n    id\n    submission(id: $submissionId) {\n      id\n      artworkExperiment(id: $experimentId) {\n        ...ArtworkExperimentFragment\n        baseline {\n          ...GameArtworkFragment\n        }\n        variant {\n          ...GameArtworkFragment\n        }\n      }\n    }\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}\n\nfragment GameArtworkFragment on GameArtwork {\n  id\n  status\n  isVariant\n  createdAt\n  updatedAt\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  covers {\n    cover16x9 {\n      ...ArtworkCoverFragment\n    }\n    cover2x3 {\n      ...ArtworkCoverFragment\n    }\n    cover1x1 {\n      ...ArtworkCoverFragment\n    }\n  }\n  videos {\n    landscape {\n      ...ArtworkVideoFragment\n    }\n    portrait {\n      ...ArtworkVideoFragment\n    }\n  }\n  artFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n    authorName\n  }\n}\n\nfragment ArtworkCoverFragment on ArtworkCover {\n  path\n  uploadId\n  tempPath\n  temporaryUrl\n  size\n}\n\nfragment ArtworkVideoFragment on ArtworkVideo {\n  original\n  thumbnail\n  sizes\n  blurredVideos\n}",
        "inputs": {}
    },
    "artworkExperimentStats": {
        "kind": "query",
        "name": "GetDeveloperArtworkExperimentStats",
        "document": "query GetDeveloperArtworkExperimentStats($submissionId: String!, $experimentId: UUID!, $device: StatsDevice, $userType: StatsUser) {\n  me {\n    id\n    submission(id: $submissionId) {\n      id\n      artworkExperiment(id: $experimentId) {\n        id\n        stats(device: $device, userType: $userType) {\n          avgDauUsers\n          baseline {\n            ...ArtworkExperimentArmStatsFragment\n          }\n          variant {\n            ...ArtworkExperimentArmStatsFragment\n          }\n          daily {\n            date\n            baseline {\n              ...ArtworkExperimentArmStatsFragment\n            }\n            variant {\n              ...ArtworkExperimentArmStatsFragment\n            }\n          }\n        }\n      }\n    }\n  }\n}\n\nfragment ArtworkExperimentArmStatsFragment on ArtworkExperimentArmStats {\n  users\n  impressions\n  plays\n  ctr\n  conversion\n  playsPerUser\n  avgPlaytime\n  retentionD1\n}",
        "inputs": {
            "StatsDevice": "desktop | mobile",
            "StatsUser": "new | returning"
        }
    },
    "artworkExperimentCreate": {
        "kind": "mutation",
        "name": "developerCreateArtworkExperiment",
        "document": "mutation developerCreateArtworkExperiment($input: DeveloperCreateArtworkExperimentInput!) {\n  developerCreateArtworkExperiment(input: $input) {\n    ...ArtworkExperimentFragment\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}",
        "inputs": {
            "DeveloperCreateArtworkExperimentInput": "{ submissionId: UUID!, name: String!, description: String, type: ArtworkExperimentType!, gameCovers: [GameCoverWithUploadedFileInput!]!, gameVideos: ArtVideoInput, start: Boolean! }",
            "ArtworkExperimentType": "COVERS | VIDEOS | BOTH",
            "GameCoverWithUploadedFileInput": "{ size: GameCoverResolution!, uploadedFile: UploadedFileInput }",
            "UploadedFileInput": "{ uploadId: String!, size: Int!, path: String! }",
            "ArtVideoInput": "{ videoThumbnail: String, videoOriginal: String, portraitVideoThumbnail: String, portraitVideoOriginal: String }"
        }
    },
    "artworkExperimentStart": {
        "kind": "mutation",
        "name": "developerStartArtworkExperiment",
        "document": "mutation developerStartArtworkExperiment($input: DeveloperStartArtworkExperimentInput!) {\n  developerStartArtworkExperiment(input: $input) {\n    ...ArtworkExperimentFragment\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}",
        "inputs": {
            "DeveloperStartArtworkExperimentInput": "{ id: UUID! }"
        }
    },
    "artworkExperimentStop": {
        "kind": "mutation",
        "name": "developerStopArtworkExperiment",
        "document": "mutation developerStopArtworkExperiment($input: DeveloperStopArtworkExperimentInput!) {\n  developerStopArtworkExperiment(input: $input) {\n    ...ArtworkExperimentFragment\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}",
        "inputs": {
            "DeveloperStopArtworkExperimentInput": "{ id: UUID! }"
        }
    },
    "artworkExperimentRevertToDraft": {
        "kind": "mutation",
        "name": "developerRevertArtworkExperimentToDraft",
        "document": "mutation developerRevertArtworkExperimentToDraft($input: DeveloperRevertArtworkExperimentToDraftInput!) {\n  developerRevertArtworkExperimentToDraft(input: $input) {\n    ...ArtworkExperimentFragment\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}",
        "inputs": {
            "DeveloperRevertArtworkExperimentToDraftInput": "{ id: UUID! }"
        }
    },
    "artworkExperimentPickWinner": {
        "kind": "mutation",
        "name": "developerPickArtworkExperimentWinner",
        "document": "mutation developerPickArtworkExperimentWinner($input: DeveloperPickArtworkExperimentWinnerInput!) {\n  developerPickArtworkExperimentWinner(input: $input) {\n    ...ArtworkExperimentFragment\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}",
        "inputs": {
            "DeveloperPickArtworkExperimentWinnerInput": "{ id: UUID!, winner: ArtworkExperimentArm! }",
            "ArtworkExperimentArm": "BASELINE | VARIANT"
        }
    },
    "artworkExperimentArchive": {
        "kind": "mutation",
        "name": "developerArchiveArtworkExperiment",
        "document": "mutation developerArchiveArtworkExperiment($input: DeveloperArchiveArtworkExperimentInput!) {\n  developerArchiveArtworkExperiment(input: $input) {\n    ...ArtworkExperimentFragment\n  }\n}\n\nfragment ArtworkExperimentFragment on ArtworkExperiment {\n  id\n  gameId\n  name\n  description\n  type\n  status\n  activeFrom\n  activeUntil\n  winner\n  qaReview\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  baselineId\n  variantId\n  createdAt\n  updatedAt\n}",
        "inputs": {
            "DeveloperArchiveArtworkExperimentInput": "{ id: UUID! }"
        }
    },
    "leaderboardOptionsUpdate": {
        "kind": "mutation",
        "name": "updateLeaderboardOptions",
        "document": "mutation updateLeaderboardOptions($input: DeveloperUpdateLeaderboardOptionsInput!) {\n  developerUpdateLeaderboardOptions(input: $input) {\n    ...FullSubmissionFragment\n  }\n}\n\nfragment FullSubmissionFragment on Submission {\n  id\n  slug\n  gameName\n  gameStatus\n  categoryId\n  categoryName\n  tagIds\n  description\n  controls\n  marketingCreativesUrl\n  steamStoreLink\n  appStoreLink\n  playStoreLink\n  playStoreDownloads\n  appStoreDownloads\n  steamDownloads\n  status\n  businessStatus\n  hadBasicLaunch\n  isOnBasicLaunch\n  hasMetrics\n  canRunArtworkExperiments\n  businessAssignee {\n    email\n  }\n  createdAt\n  submittedOn\n  slug\n  mobileFriendly\n  hasActiveArtworkExperiment\n  hasPendingBuildUpdate\n  hasPendingArtUpdate\n  artworkVersions {\n    ...GameArtworkFragment\n  }\n  landscapeCover {\n    path\n    temporaryUrl(preferPath: true)\n  }\n  filesChanged\n  iframeLinkChanged\n  developer {\n    id\n    hasReleaseRights\n  }\n  multiplayerOptions {\n    isMultiplayer\n    supportsInstantJoin\n    hasModeratedChat\n    supportsPrivateLobby\n    instantJoinLaunchesInPrivateLobby\n    minLobbySize\n    maxLobbySize\n  }\n  gameBuilds {\n    ...GameBuildFragment\n  }\n  rawRevenueShareOptions\n  revenueShareVersion\n  isInvited\n  isFullLaunch\n  basicLaunchOn\n  basicLaunchExtendedOn\n  basicLaunchRestartedByDeveloperOn\n  basicLaunchExpiresOn\n  basicLaunchEffectiveEndsOn\n  legalFormStatus\n  statusChanges {\n    status\n    changedOn\n    isFullLaunch\n  }\n  game {\n    id\n    addedOn\n    allowIap\n    allowLeaderboard\n    hasLeaderboard\n    rawLeaderboardOptions\n    leaderboardFlaggingDisabled\n    leaderboardAutoDeleteFlaggedScores\n    leaderboardGuide {\n      ...TranslatedEntryFragment\n    }\n  }\n  acceptedTermsVersion\n  gameJamId\n  skipFileChecks\n  generalFeedback {\n    id\n    authorId\n    authorName\n    text\n    isFixed\n    deadline\n    createdAt\n  }\n  currentArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  allArtFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n  }\n  currentBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  allBuildFeedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n  rejectionFeedback\n  toolsUsed\n  toolsUsedOther\n  isFastLane\n}\n\nfragment GameArtworkFragment on GameArtwork {\n  id\n  status\n  isVariant\n  createdAt\n  updatedAt\n  statusChanges {\n    status\n    authorId\n    authorName\n    changedOn\n  }\n  covers {\n    cover16x9 {\n      ...ArtworkCoverFragment\n    }\n    cover2x3 {\n      ...ArtworkCoverFragment\n    }\n    cover1x1 {\n      ...ArtworkCoverFragment\n    }\n  }\n  videos {\n    landscape {\n      ...ArtworkVideoFragment\n    }\n    portrait {\n      ...ArtworkVideoFragment\n    }\n  }\n  artFeedback {\n    id\n    versionId\n    authorId\n    text\n    createdAt\n    authorName\n  }\n}\n\nfragment ArtworkCoverFragment on ArtworkCover {\n  path\n  uploadId\n  tempPath\n  temporaryUrl\n  size\n}\n\nfragment ArtworkVideoFragment on ArtworkVideo {\n  original\n  thumbnail\n  sizes\n  blurredVideos\n}\n\nfragment GameBuildFragment on GameBuild {\n  id\n  gameId\n  createdAt\n  status\n  loaderType\n  loaderConfigJson\n  gameframeConfigJson\n  files {\n    ...GameFileFragment\n  }\n  apsConfig {\n    progressType\n  }\n  unityConfig {\n    saveFileNames\n  }\n  totalFileSize\n  s3Location\n  fullscreen\n  iosFriendly\n  iosAppFriendly\n  androidFriendly\n  androidAppFriendly\n  isEligibleForMobileHomepage\n  chromebookFriendly\n  safariFriendly\n  hasIap\n  hasLeaderboard\n  mobileOrientation\n  allowEmbed\n  sandbox\n  platformAudioMuteSupported\n  qaResult {\n    ...QAResultFragment\n  }\n  adminQaResult {\n    ...QAResultFragment\n  }\n  updateNotes\n  statusChanges {\n    status\n    changedOn\n    authorName\n    isFullLaunch\n  }\n  feedback {\n    id\n    text\n    type\n    authorName\n    createdAt\n  }\n}\n\nfragment GameFileFragment on GameFile {\n  uploadFileId\n  fileName\n  publicUrl\n  size\n}\n\nfragment QAResultFragment on QAResult {\n  detectedSDKFunctionality\n  basicRequirements {\n    ...QABasicRequirementsFragment\n  }\n  fullRequirements {\n    ...QAFullRequirementsFragment\n  }\n  SDKImplemented\n  adScenario\n  SDKInfo {\n    sdkType\n    version\n    wrapper {\n      engine\n      sdkVersion\n    }\n  }\n  initialLoadSizeBytes\n  maxUsedMemoryBytes\n  sdkLoadedFromUs\n  SDKFeatures\n  failedSDKFeatures\n  unfulfilledMainRequirements\n}\n\nfragment QABasicRequirementsFragment on BasicRequirements {\n  initialDownloadSize\n  initialLoadTime\n  firstGameplayStart\n  gameplayChecks\n  noExternalAds\n  noExternalLogin\n  chromeEdgeFriendly\n  mobileFriendly\n  gameplayStart\n  runsOnCrazyGamesDomains\n  inviteLinkFunctionalityUsed\n  inviteButtonFunctionalityUsed\n  inviteButtonUsedCorrectly\n  isInstantMultiplayerSupported\n  hasChat\n  friendInvitationFlows\n  retainsFriendsInLobby\n  supportsDisableChat\n  mentionsTermsAndPrivacy\n  joinRoomListenerUsed\n  usesUpdateMultiplerRoomData\n}\n\nfragment QAFullRequirementsFragment on FullRequirements {\n  startsAndStopsGameplay\n  landsUserInGameplay\n  adheresToAdsRequirements\n  progressLinkedToCzyAccount\n  useCzyUsernameAndAvatar\n  automaticLogicCzyUsers\n  getXsollaUserToken\n  IAPWorksCorrectly\n  chromebookFriendly\n  adsPlacedCorrectly\n  midgameAd\n  rewardedAd\n  banner\n  adBlockSupported\n  savesAndLoadsProgress\n  usesUnityCustomBuild\n  submitScore\n  audioChanged\n}\n\nfragment TranslatedEntryFragment on TranslatedEntry {\n  locale\n  text\n}",
        "inputs": {
            "DeveloperUpdateLeaderboardOptionsInput": "{ id: UUID!, leaderboardOptions: String! }"
        }
    },
    "leaderboardResetSeason": {
        "kind": "mutation",
        "name": "developerResetCurrentSeasonScores",
        "document": "mutation developerResetCurrentSeasonScores($input: DeveloperResetCurrentSeasonScoresInput!) {\n  developerResetCurrentSeasonScores(input: $input)\n}",
        "inputs": {
            "DeveloperResetCurrentSeasonScoresInput": "{ id: UUID! }"
        }
    },
    "leaderboardScores": {
        "kind": "query",
        "name": "GetLeaderboardScores",
        "document": "query GetLeaderboardScores($submissionId: String!, $input: UserLeaderboardScoresInput!) {\n  me {\n    id\n    submission(id: $submissionId) {\n      id\n      leaderboardScores(input: $input) {\n        nodes {\n          userId\n          username\n          userCountryCode\n          userCreatedAt\n          userScore\n          userRank\n          seasonId\n          createdAt\n          updatedAt\n          isFlagged\n          flaggedAt\n          flaggedReasons\n          isBackendScore\n          seasonPlayedTime\n        }\n        count\n        seasonId\n        seasonEndDate\n        pageInfo {\n          hasNextPage\n        }\n      }\n    }\n  }\n}",
        "inputs": {
            "UserLeaderboardScoresInput": "{ gameId: Int!, offset: Int!, limit: Int!, filters: UserLeaderboardScoresFiltersInput }",
            "UserLeaderboardScoresFiltersInput": "{ accountId: String, score: ScoreFilterInput }",
            "ScoreFilterInput": "{ operator: ScoreFilterOperator!, value: Float! }",
            "ScoreFilterOperator": "LT | GT | EQ"
        }
    },
    "leaderboardSeasonStats": {
        "kind": "query",
        "name": "GetLeaderboardSeasonStats",
        "document": "query GetLeaderboardSeasonStats($submissionId: String!) {\n  me {\n    id\n    submission(id: $submissionId) {\n      id\n      leaderboardSeasonStats {\n        seasonId\n        startDate\n        endDate\n        totalPlayers\n        highScore\n        avgTop100Score\n        returningPlayers\n        recurringPlayers\n        retentionRate\n      }\n    }\n  }\n}",
        "inputs": {}
    },
    "leaderboardDeleteScore": {
        "kind": "mutation",
        "name": "DeleteLeaderboardScore",
        "document": "mutation DeleteLeaderboardScore($input: DeleteUserLeaderboardScoreInput!) {\n  developerGameDeleteLeaderboardScore(input: $input) {\n    success\n  }\n}",
        "inputs": {
            "DeleteUserLeaderboardScoreInput": "{ gameId: Int!, userId: String!, seasonId: String! }"
        }
    },
    "leaderboardApproveFlaggedScore": {
        "kind": "mutation",
        "name": "ApproveFlaggedLeaderboardScore",
        "document": "mutation ApproveFlaggedLeaderboardScore($input: ApproveFlaggedLeaderboardScoreInput!) {\n  developerApproveFlaggedLeaderboardScore(input: $input) {\n    success\n  }\n}",
        "inputs": {
            "ApproveFlaggedLeaderboardScoreInput": "{ gameId: Int!, userId: String!, seasonId: String! }"
        }
    },
    "leaderboardFlaggingUpdate": {
        "kind": "mutation",
        "name": "UpdateLeaderboardFlagging",
        "document": "mutation UpdateLeaderboardFlagging($input: UpdateLeaderboardFlaggingInput!) {\n  developerUpdateLeaderboardFlagging(input: $input) {\n    id\n    leaderboardFlaggingDisabled\n    leaderboardAutoDeleteFlaggedScores\n  }\n}",
        "inputs": {
            "UpdateLeaderboardFlaggingInput": "{ gameId: Int!, leaderboardFlaggingDisabled: Boolean!, leaderboardAutoDeleteFlaggedScores: Boolean! }"
        }
    },
    "feedbacks": {
        "kind": "query",
        "name": "GetGameFeedbacks",
        "document": "query GetGameFeedbacks($gameId: Int!, $filter: GameFeedbackFilterInput!, $offset: Int!, $limit: Int!, $sortOrder: GameFeedbackSortOrder!) {\n  gameFeedbacks(\n    gameId: $gameId\n    filter: $filter\n    offset: $offset\n    limit: $limit\n    sortOrder: $sortOrder\n  ) {\n    nodes {\n      feedbackId\n      gameId\n      time\n      feedbackType\n      feedback\n      englishFeedback\n      originalLanguage\n      userId\n      accountId\n      email\n      country\n      os\n      device\n      browser\n      locale\n      portalVersion\n      applicationType\n      profileUrl\n      gameContext\n      screenshotS3Location\n      isRead\n      isArchived\n    }\n    count\n    pageInfo {\n      hasNextPage\n    }\n  }\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER",
            "GameFeedbackSortOrder": "ASC | DESC"
        }
    },
    "feedbackTypeCounts": {
        "kind": "query",
        "name": "GetGameFeedbackTypeCounts",
        "document": "query GetGameFeedbackTypeCounts($gameId: Int!, $filter: GameFeedbackFilterInput!) {\n  gameFeedbackTypeCounts(gameId: $gameId, filter: $filter) {\n    feedbackType\n    count\n  }\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER"
        }
    },
    "feedbackOsCounts": {
        "kind": "query",
        "name": "GetGameFeedbackOsCounts",
        "document": "query GetGameFeedbackOsCounts($gameId: Int!, $filter: GameFeedbackFilterInput!) {\n  gameFeedbackOsCounts(gameId: $gameId, filter: $filter) {\n    os\n    count\n  }\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER"
        }
    },
    "feedbackTypeTimeline": {
        "kind": "query",
        "name": "GetGameFeedbackTypeTimelineCounts",
        "document": "query GetGameFeedbackTypeTimelineCounts($gameId: Int!, $filter: GameFeedbackFilterInput!, $bucket: GameFeedbackTimeBucket!) {\n  gameFeedbackTypeTimelineCounts(\n    gameId: $gameId\n    filter: $filter\n    bucket: $bucket\n  ) {\n    bucketStart\n    feedbackType\n    count\n  }\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER",
            "GameFeedbackTimeBucket": "DAY | WEEK | MONTH"
        }
    },
    "feedbackDailyPerThousandPlays": {
        "kind": "query",
        "name": "GetGameFeedbackDailyCountsPerThousandPlays",
        "document": "query GetGameFeedbackDailyCountsPerThousandPlays($gameId: Int!, $filter: GameFeedbackFilterInput!) {\n  gameFeedbackDailyCountsPerThousandPlays(gameId: $gameId, filter: $filter) {\n    day\n    countPerThousandPlays\n  }\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER"
        }
    },
    "feedbackFilters": {
        "kind": "query",
        "name": "GetGameFeedbackFilters",
        "document": "query GetGameFeedbackFilters($gameId: Int!) {\n  gameFeedbackFilters(gameId: $gameId) {\n    browsers\n    devices\n    oses\n  }\n}",
        "inputs": {}
    },
    "feedbackExports": {
        "kind": "query",
        "name": "GetGameFeedbackExports",
        "document": "query GetGameFeedbackExports($gameId: Int!) {\n  gameFeedbackExports(gameId: $gameId) {\n    id\n    status\n    downloadUrl\n  }\n}",
        "inputs": {}
    },
    "feedbackMarkRead": {
        "kind": "mutation",
        "name": "GameFeedbackMarkAsRead",
        "document": "mutation GameFeedbackMarkAsRead($gameId: Int!, $feedbackId: String!) {\n  gameFeedbackMarkAsRead(gameId: $gameId, feedbackId: $feedbackId) {\n    feedbackId\n    isRead\n  }\n}",
        "inputs": {}
    },
    "feedbackMarkUnread": {
        "kind": "mutation",
        "name": "GameFeedbackMarkAsUnread",
        "document": "mutation GameFeedbackMarkAsUnread($gameId: Int!, $feedbackId: String!) {\n  gameFeedbackMarkAsUnread(gameId: $gameId, feedbackId: $feedbackId) {\n    feedbackId\n    isRead\n  }\n}",
        "inputs": {}
    },
    "feedbackArchive": {
        "kind": "mutation",
        "name": "GameFeedbackArchive",
        "document": "mutation GameFeedbackArchive($gameId: Int!, $feedbackId: String!) {\n  gameFeedbackArchive(gameId: $gameId, feedbackId: $feedbackId) {\n    feedbackId\n    isArchived\n  }\n}",
        "inputs": {}
    },
    "feedbackUnarchive": {
        "kind": "mutation",
        "name": "GameFeedbackUnarchive",
        "document": "mutation GameFeedbackUnarchive($gameId: Int!, $feedbackId: String!) {\n  gameFeedbackUnarchive(gameId: $gameId, feedbackId: $feedbackId) {\n    feedbackId\n    isArchived\n  }\n}",
        "inputs": {}
    },
    "feedbackMarkReadBatch": {
        "kind": "mutation",
        "name": "GameFeedbackMarkAsReadBatch",
        "document": "mutation GameFeedbackMarkAsReadBatch($gameId: Int!, $feedbackIds: [String!]!) {\n  gameFeedbackMarkAsReadBatch(gameId: $gameId, feedbackIds: $feedbackIds) {\n    updatedCount\n  }\n}",
        "inputs": {}
    },
    "feedbackMarkUnreadBatch": {
        "kind": "mutation",
        "name": "GameFeedbackMarkAsUnreadBatch",
        "document": "mutation GameFeedbackMarkAsUnreadBatch($gameId: Int!, $feedbackIds: [String!]!) {\n  gameFeedbackMarkAsUnreadBatch(gameId: $gameId, feedbackIds: $feedbackIds) {\n    updatedCount\n  }\n}",
        "inputs": {}
    },
    "feedbackArchiveBatch": {
        "kind": "mutation",
        "name": "GameFeedbackArchiveBatch",
        "document": "mutation GameFeedbackArchiveBatch($gameId: Int!, $feedbackIds: [String!]!) {\n  gameFeedbackArchiveBatch(gameId: $gameId, feedbackIds: $feedbackIds) {\n    updatedCount\n  }\n}",
        "inputs": {}
    },
    "feedbackUnarchiveBatch": {
        "kind": "mutation",
        "name": "GameFeedbackUnarchiveBatch",
        "document": "mutation GameFeedbackUnarchiveBatch($gameId: Int!, $feedbackIds: [String!]!) {\n  gameFeedbackUnarchiveBatch(gameId: $gameId, feedbackIds: $feedbackIds) {\n    updatedCount\n  }\n}",
        "inputs": {}
    },
    "feedbackBulkRead": {
        "kind": "mutation",
        "name": "GameFeedbackBulkUpdateReadStatus",
        "document": "mutation GameFeedbackBulkUpdateReadStatus($gameId: Int!, $filter: GameFeedbackFilterInput!, $isRead: Boolean!) {\n  gameFeedbackBulkUpdateReadStatus(\n    gameId: $gameId\n    filter: $filter\n    isRead: $isRead\n  )\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER"
        }
    },
    "feedbackBulkArchive": {
        "kind": "mutation",
        "name": "GameFeedbackBulkUpdateArchivedStatus",
        "document": "mutation GameFeedbackBulkUpdateArchivedStatus($gameId: Int!, $filter: GameFeedbackFilterInput!, $isArchived: Boolean!) {\n  gameFeedbackBulkUpdateArchivedStatus(\n    gameId: $gameId\n    filter: $filter\n    isArchived: $isArchived\n  )\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER"
        }
    },
    "developerPreferences": {
        "kind": "query",
        "name": "GetDeveloperPreferences",
        "document": "query GetDeveloperPreferences {\n  developerPreferences {\n    gameFeedbackTablePreferences {\n      columnsOrder\n      hiddenColumns\n    }\n  }\n}",
        "inputs": {}
    },
    "developerPreferencesSave": {
        "kind": "mutation",
        "name": "SaveDeveloperPreferences",
        "document": "mutation SaveDeveloperPreferences($input: SaveDeveloperPreferencesInput!) {\n  developerPreferencesSave(input: $input) {\n    gameFeedbackTablePreferences {\n      columnsOrder\n      hiddenColumns\n    }\n  }\n}",
        "inputs": {
            "SaveDeveloperPreferencesInput": "{ gameFeedbackTablePreferences: GameFeedbackTablePreferencesInput! }",
            "GameFeedbackTablePreferencesInput": "{ columnsOrder: [String!]!, hiddenColumns: [String!]! }"
        }
    },
    "tipaltiIframeUrls": {
        "kind": "query",
        "name": "GetTipaltiIframeUrls",
        "document": "query GetTipaltiIframeUrls {\n  tipaltiIframeUrls {\n    paymentDetailsUrl\n    invoiceHistoryUrl\n    paymentHistoryUrl\n  }\n}",
        "inputs": {}
    },
    "tipaltiUserData": {
        "kind": "query",
        "name": "GetTipaltiUserData",
        "document": "query GetTipaltiUserData {\n  tipaltiUserData {\n    hasCompletedPaymentDetails\n  }\n}",
        "inputs": {}
    },
    "feedbackExport": {
        "kind": "mutation",
        "name": "FeedbackExport",
        "document": "mutation FeedbackExport($gameId: Int!, $filter: GameFeedbackFilterInput!) {\n  exportGameFeedback(gameId: $gameId, filter: $filter) {\n    id\n    status\n    createdAt\n    updatedAt\n    completedAt\n    downloadUrl\n    recordCount\n  }\n}",
        "inputs": {
            "GameFeedbackFilterInput": "{ feedbackType: GameFeedbackType, dateFrom: StartDate, dateUntil: EndDate, isRead: Boolean, isArchived: Boolean, browser: String, device: String, os: String }",
            "GameFeedbackType": "NO_LOAD | CONTROLS_NOT_WORKING | BUGS_CRASHES | PROGRESS_LOST | INAPPROPRIATE | INGAME_PURCHASE_ISSUE | SUGGESTION | OTHER"
        }
    },
    "statsFreshness": {
        "kind": "query",
        "name": "StatsFreshness",
        "document": "query StatsFreshness {\n  statsFreshness {\n    revenueLastImportedDay\n    adImpressionsLastImportedDay\n  }\n}",
        "inputs": {}
    }
};
