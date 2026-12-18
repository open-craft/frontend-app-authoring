import React from 'react';

import { COURSE_CREATOR_STATES } from '@src/constants';
import { CardItem as GenericCardItem, CardItemProps } from '@src/generic/card-item';
import { useStudioHomeData } from '../data/apiHooks';

export { MakeLinkOrSpan, PrevToNextName } from '@src/generic/card-item';

export const CardItem: React.FC<CardItemProps> = (props) => {
  const { data: studioHomeData } = useStudioHomeData();
  const {
    allowCourseReruns,
    courseCreatorStatus,
    rerunCreatorStatus,
  } = studioHomeData || {};
  const showRerunLink = Boolean(
    allowCourseReruns
      && rerunCreatorStatus
      && courseCreatorStatus === COURSE_CREATOR_STATES.granted,
  );
  return <GenericCardItem {...props} showRerunLink={props.showRerunLink ?? showRerunLink} />;
};
