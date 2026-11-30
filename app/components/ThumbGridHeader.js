import React from 'react';
import PropTypes from 'prop-types';
import log from 'electron-log';
import { getTextWidth } from '../utils/utils';
import { fitHeaderTitle } from '../utils/desktopIntegration';
import {
  DEFAULT_MIN_MOVIEPRINTWIDTH_MARGIN
} from '../utils/constants';
import styles from './ThumbGrid.css';

// import movieprint from './../img/Thumb_MOVIEPRINT.png';
import movieprint from './../img/MoviePrint-titleimage.svg';

const ThumbGridHeader = ({
  filePath,
  fileName,
  fileDetails,
  showPathInHeader,
  showDetailsInHeader,
  showTimelineInHeader,
  moviePrintWidth,
  headerHeight,
  logoHeight,
  thumbMargin,
  inPointPositionOnTimeline,
  cutWidthOnTimeLine,
  allFrameNumbersInPercentArray,
  isViewForPrinting,
}) => {
  const headerMarginRatioTop = 0.25; // 25% of height
  const headerImageRatio = 0.5; // 50% of height
  const textRatio = 0.25; // 25% of height

  // Reserve the logo, both paddings, header margins and a small rounding allowance.
  const logoAspectRatio = 385 / 69.0;
  const spaceForFileName = Math.max(0, moviePrintWidth - thumbMargin * 3 -
    (isViewForPrinting ? 0 : DEFAULT_MIN_MOVIEPRINTWIDTH_MARGIN) - 4 -
    (logoHeight * textRatio * 2) - (logoHeight * headerImageRatio * logoAspectRatio) - 4);
  const { text: titleText, size: titleTextSize } = fitHeaderTitle(
    fileName, spaceForFileName, logoHeight * textRatio * 1.5, logoHeight * textRatio * 1.2,
    (value, size) => getTextWidth(value, `bold ${size}px "Open sans", sans-serif`),
  );
  return (
    <div
      data-tid='thumbGridHeaderDiv'
      className={styles.gridHeader}
      style={{
        height: headerHeight,
        marginBottom: thumbMargin,
        marginLeft: thumbMargin,
        marginRight: thumbMargin * 2 + (isViewForPrinting ? 0 : DEFAULT_MIN_MOVIEPRINTWIDTH_MARGIN),
      }}
    >
      <div
        className={styles.gridHeaderImageAndText}
        style={{
          transform: `translate(0px, ${logoHeight * headerMarginRatioTop}px)`,
          width: '100%',
        }}
      >
        <img
          data-tid='gridHeaderImg'
          className={styles.gridHeaderImage}
          src={movieprint}
          alt=""
          height={`${logoHeight * headerImageRatio}px`}
          style={{
            paddingLeft: `${logoHeight * textRatio}px`,
          }}
        />
        <div
          className={styles.gridHeaderText}
          style={{
            fontSize: `${logoHeight * textRatio}px`,
            float: 'right',
            boxSizing: 'content-box',
            width: spaceForFileName,
            paddingRight: `${logoHeight * textRatio}px`,
            lineHeight: `${logoHeight * textRatio * 1.8}px`,
          }}
        >
          <div
            data-tid='movieTitleText'
            className={styles.gridHeaderTextName}
            style={{
              fontSize: `${titleTextSize}px`,
              marginBottom: `${logoHeight * textRatio * 0.5}px`,
            }}
          >
            {titleText}
          </div>
          {showPathInHeader && <div
            data-tid='filePathText'
            style={{
              lineHeight: `${logoHeight * textRatio * 1.5}px`,
              textAlign: 'right',
            }}
          >
            {(filePath !== '') && `${filePath.substr(0, filePath.lastIndexOf('/'))}/`}
          </div>}
          {showDetailsInHeader && <div
            data-tid='fileDetailsText'
            style={{
              lineHeight: `${logoHeight * textRatio * 1.5}px`,
              textAlign: 'right',
            }}
          >
            {fileDetails}
          </div>}
        </div>
        {showTimelineInHeader && <div
          data-tid='timelineWrapperDiv'
          className={styles.timelineWrapper}
          style={{
            height: `${logoHeight * textRatio * 1.2}px`,
            marginLeft: `${logoHeight * textRatio}px`,
            marginRight: `${logoHeight * textRatio}px`,
          }}
        >
          <div
            className={`${styles.timelineCut}`}
            style={{
              left: `${inPointPositionOnTimeline}%`,
              width: `${cutWidthOnTimeLine}%`,
            }}
          />
          {allFrameNumbersInPercentArray.map(frameInPercent => (
            <div
              key={frameInPercent}
              className={`${styles.timelineThumbIndicator}`}
              style={{
                left: `${frameInPercent}%`,
                height: `${logoHeight * textRatio * 1.2}px`,
              }}
            />
            )
          )}
        </div>}
      </div>
    </div>
  );
};

ThumbGridHeader.defaultProps = {
};

ThumbGridHeader.propTypes = {
  filePath: PropTypes.string.isRequired,
  fileName: PropTypes.string.isRequired,
  fileDetails: PropTypes.string.isRequired,
  headerHeight: PropTypes.number.isRequired,
  logoHeight: PropTypes.number.isRequired,
  thumbMargin: PropTypes.number.isRequired,
};

export default ThumbGridHeader;
